const cron = require('node-cron');
const { PrismaClient } = require('@prisma/client');
const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');
require('dotenv').config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });
const nodemailer = require('nodemailer');
const transporter = nodemailer.createTransport({
    host: 'smtp-relay.brevo.com',
    port: 587,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

const sendEmail = (to, subject, text) => {
    if (!to) return;
    transporter.sendMail({
        from: process.env.SMTP_FROM || 'noreply@nestara.com',
        to,
        subject: `Nestara: ${subject}`,
        text
    }).catch(e => console.log(`[Dev Notice] SMTP Failed for ${to}: ${subject}`));
};

const processPenalties = async () => {
    console.log('[Cron] Processing penalties...');
    try {
        const pendingFees = await prisma.payment.findMany({
            where: {
                type: 'FEE',
                status: 'PENDING',
                deadline: { lt: new Date() }
            },
            include: { student: true }
        });

        for (const fee of pendingFees) {
            const now = new Date();
            const daysLate = Math.floor((now - new Date(fee.deadline)) / (1000 * 60 * 60 * 24));
            
            if (daysLate >= 30) {
                // Block access
                if (!fee.student.isBlocked) {
                    await prisma.user.update({
                        where: { id: fee.student.id },
                        data: { isBlocked: true }
                    });
                    sendEmail(fee.student.parentEmail, 'Access Blocked', `Dear Parent,\n\nThe fee deadline for ${fee.student.name} is over 30 days late. Access to the student portal has been blocked. Please clear the pending dues immediately.\n\nRegards,\nNestara Admin`);
                }
            } else if (daysLate >= 7) {
                // Add 10,000/day
                await prisma.payment.create({
                    data: {
                        title: `Late Penalty (1 Week+) - ${now.toISOString().split('T')[0]}`,
                        amount: 10000,
                        type: 'PENALTY',
                        studentId: fee.student.id
                    }
                });
                sendEmail(fee.student.parentEmail, 'Severe Penalty Warning', `Dear Parent,\n\nThe fee for ${fee.student.name} is over 7 days late. A daily penalty of ₹10,000 has been applied. Please clear the pending dues immediately.\n\nRegards,\nNestara Admin`);
            } else if (daysLate > 0) {
                // Add 5,000/day
                await prisma.payment.create({
                    data: {
                        title: `Late Penalty - ${now.toISOString().split('T')[0]}`,
                        amount: 5000,
                        type: 'PENALTY',
                        studentId: fee.student.id
                    }
                });
                sendEmail(fee.student.parentEmail, 'Penalty Warning', `Dear Parent,\n\nThe fee for ${fee.student.name} is late. A daily penalty of ₹5,000 has been applied. Please clear the pending dues.\n\nRegards,\nNestara Admin`);
            }
        }
        console.log('[Cron] Penalty processing complete.');
    } catch (err) {
        console.error('[Cron] Error processing penalties:', err);
    }
};

const startCron = () => {
    // Run daily at midnight
    cron.schedule('0 0 * * *', async () => {
        await processPenalties();
    });
};

module.exports = { startCron, processPenalties };
