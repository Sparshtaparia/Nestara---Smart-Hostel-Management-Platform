const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('@prisma/client');
const nodemailer = require('nodemailer');

const router = express.Router();
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });
const JWT_SECRET = process.env.JWT_SECRET || 'fallback-secret-for-dev';

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp-relay.brevo.com',
    port: process.env.SMTP_PORT || 587,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

// Middleware for auth
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    
    if (token == null) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
};

// ================= AUTH ROUTES =================
router.post('/auth/setup/otp', async (req, res) => {
    try {
        const { email, parentEmail } = req.body;
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user) return res.status(404).json({ error: 'Student not found.' });
        if (user.password) return res.status(400).json({ error: 'Account already activated.' });
        
        const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
        const expiresAt = new Date(Date.now() + 10 * 60000);
        
        await prisma.oTP.create({
            data: { code: otpCode, email: parentEmail, expiresAt }
        });
        
        try {
            await transporter.sendMail({
                from: process.env.SMTP_FROM || 'noreply@nestara.com',
                to: parentEmail,
                subject: 'Nestara Account Activation OTP',
                text: `Parent verification OTP is: ${otpCode}`
            });
        } catch(e) { console.log(`[Dev Notice] Setup OTP for ${parentEmail} is ${otpCode}`); }
        
        res.json({ message: 'OTP sent to parent email' });
    } catch(err) { res.status(500).json({ error: 'Failed to send OTP' }); }
});

router.post('/auth/setup', async (req, res) => {
    try {
        const { email, password, parentEmail, otp, imageBase64 } = req.body;
        const user = await prisma.user.findUnique({ where: { email } });
        
        if (!user) return res.status(404).json({ error: 'Identity not found in system.' });
        if (user.password) return res.status(400).json({ error: 'Account already activated. Please login.' });
        
        // Verify OTP
        if (user.role === 'STUDENT') {
            const validOtp = await prisma.oTP.findFirst({
                where: { email: parentEmail, code: otp, expiresAt: { gt: new Date() } }
            });
            if (!validOtp) return res.status(400).json({ error: 'Invalid or expired OTP.' });
            await prisma.oTP.delete({ where: { id: validOtp.id } });
        }
        
        // Extract Face Encoding
        let faceEncodingStr = null;
        if (user.role === 'STUDENT') {
            if (imageBase64) {
                const aiRes = await fetch('http://127.0.0.1:8000/extract-face', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ image_base64: imageBase64 })
                });
                if (aiRes.ok) {
                    const aiData = await aiRes.json();
                    if (aiData.encoding) {
                        faceEncodingStr = JSON.stringify(aiData.encoding);
                    } else {
                        return res.status(400).json({ error: 'No face detected in the image.' });
                    }
                } else {
                    return res.status(500).json({ error: 'AI Service failed to process image.' });
                }
            } else {
                return res.status(400).json({ error: 'Profile image is required for ML verification.' });
            }
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        await prisma.user.update({
            where: { email },
            data: { 
                password: hashedPassword, 
                parentEmail: user.role === 'STUDENT' ? parentEmail : user.parentEmail, 
                faceEncoding: faceEncodingStr, 
                profilePicture: imageBase64 || user.profilePicture 
            }
        });
        
        const token = jwt.sign({ id: user.id, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ token, role: user.role, name: user.name, id: user.id });
    } catch (error) {
        res.status(500).json({ error: 'Activation failed' });
    }
});

router.post('/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await prisma.user.findUnique({ where: { email } });
        
        if (!user) return res.status(401).json({ error: 'Invalid email or password' });
        if (user.isBlocked) return res.status(403).json({ error: 'Account blocked due to unpaid fees.' });
        if (!user.password) return res.status(403).json({ error: 'Account pending activation. Please use Setup Account.' });
        if (!(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }
        
        const token = jwt.sign({ id: user.id, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '24h' });
        res.json({ token, role: user.role, name: user.name, id: user.id });
    } catch (error) {
        res.status(500).json({ error: 'Login failed' });
    }
});

// ================= GUEST OTP AUTH =================
router.post('/auth/guest/otp', async (req, res) => {
    try {
        const { studentName, uniqueId } = req.body;
        const student = await prisma.user.findFirst({
            where: { uniqueId, name: studentName, role: 'STUDENT' }
        });

        if (!student) return res.status(404).json({ error: 'Student details not found or mismatched.' });
        if (!student.parentEmail) return res.status(400).json({ error: 'Parent email is not registered for this student.' });

        const otpCode = Math.floor(100000 + Math.random() * 900000).toString(); // 6 digits
        const expiresAt = new Date(Date.now() + 10 * 60000); // 10 mins

        await prisma.oTP.create({
            data: { code: otpCode, email: student.parentEmail, expiresAt }
        });

        // Try to send email, log if Brevo isn't configured yet
        try {
            await transporter.sendMail({
                from: process.env.SMTP_FROM || 'noreply@nestara.com',
                to: student.parentEmail,
                subject: 'Nestara Guest Portal OTP',
                text: `Your OTP for accessing the Nestara Guest Portal is: ${otpCode}. It expires in 10 minutes.`
            });
        } catch(e) {
            console.log(`[Dev Notice] SMTP Failed. OTP for ${student.parentEmail} is: ${otpCode}`);
        }

        res.json({ message: 'OTP sent to registered parent email.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Failed to generate OTP' });
    }
});

router.post('/auth/guest/verify', async (req, res) => {
    try {
        const { studentName, uniqueId, otp } = req.body;
        const student = await prisma.user.findFirst({
            where: { uniqueId, name: studentName, role: 'STUDENT' }
        });

        if (!student) return res.status(404).json({ error: 'Student details invalid.' });

        const validOtp = await prisma.oTP.findFirst({
            where: { email: student.parentEmail, code: otp, expiresAt: { gt: new Date() } }
        });

        if (!validOtp) return res.status(400).json({ error: 'Invalid or expired OTP.' });

        // Clean up OTP
        await prisma.oTP.delete({ where: { id: validOtp.id } });

        // Issue Guest JWT
        const token = jwt.sign({ id: 'guest-' + Date.now(), role: 'GUEST', name: 'Guest of ' + student.name, targetStudentId: student.id }, JWT_SECRET, { expiresIn: '2h' });
        res.json({ token, role: 'GUEST', name: 'Guest of ' + student.name, targetStudentId: student.id });
    } catch (error) {
        res.status(500).json({ error: 'OTP Verification failed' });
    }
});

// ================= ADMIN CRUD =================
router.post('/admin/users', authenticateToken, async (req, res) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    
    try {
        const { email, name, role, roomId, uniqueId, parentEmail } = req.body;
        const user = await prisma.user.create({
            data: { email, name, role, roomId: roomId || null, uniqueId: uniqueId || null, parentEmail: parentEmail || null, password: null }
        });
        res.status(201).json(user);
    } catch (error) {
        res.status(400).json({ error: 'Failed to create user. Ensure unique ID and email are not duplicates.' });
    }
});

router.put('/admin/users/:id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    
    try {
        const { email, name, role, roomId, uniqueId, parentEmail } = req.body;
        const user = await prisma.user.update({
            where: { id: req.params.id },
            data: { email, name, role, roomId: roomId || null, uniqueId: uniqueId || null, parentEmail: parentEmail || null }
        });
        if (user.role === 'STUDENT') {
            await prisma.notification.create({
                data: {
                    studentId: user.id,
                    title: 'Profile Updated',
                    message: 'Your profile details or room assignment was updated by the Admin.'
                }
            });
        }
        res.json(user);
    } catch (error) {
        res.status(400).json({ error: 'Failed to update user' });
    }
});

router.delete('/admin/users/:id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    
    try {
        await prisma.user.delete({ where: { id: req.params.id } });
        res.json({ message: 'User deleted' });
    } catch (error) {
        res.status(400).json({ error: 'Failed to delete user' });
    }
});

// ================= USER ROUTES =================
router.get('/me', authenticateToken, async (req, res) => {
    try {
        if(req.user.role === 'GUEST') return res.json(req.user);
        
        const user = await prisma.user.findUnique({
            where: { id: req.user.id },
            include: { room: true }
        });
        if (!user) return res.status(404).json({ error: 'User not found' });
        delete user.password; // Don't send password hash
        res.json(user);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch user' });
    }
});

router.get('/users', authenticateToken, async (req, res) => {
    if (req.user.role === 'STUDENT') return res.status(403).json({ error: 'Unauthorized' });
    
    try {
        const { role } = req.query;
        const query = role ? { where: { role: role.toUpperCase() } } : {};
        const users = await prisma.user.findMany({
            ...query,
            select: { id: true, name: true, email: true, role: true, uniqueId: true, parentEmail: true, password: true, roomId: true, profilePicture: true, room: { select: { id: true, block: true } } }
        });
        // Map password existence to an active flag
        const mappedUsers = users.map(u => ({...u, activated: u.password !== null}));
        mappedUsers.forEach(u => delete u.password);
        res.json(mappedUsers);
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

// ================= ANNOUNCEMENTS =================
router.get('/announcements', authenticateToken, async (req, res) => {
    try {
        const query = req.user.role === 'ADMIN' ? {} : 
                      req.user.role === 'WARDEN' ? { where: { OR: [{ targetRole: 'ALL' }, { targetRole: 'WARDEN' }] } } :
                      { where: { OR: [{ targetRole: 'ALL' }, { targetRole: 'STUDENT' }] } };
                      
        const announcements = await prisma.announcement.findMany({
            ...query,
            include: { author: { select: { name: true, role: true } } },
            orderBy: { createdAt: 'desc' }
        });
        res.json(announcements);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch announcements' });
    }
});

router.post('/announcements', authenticateToken, async (req, res) => {
    if (req.user.role !== 'ADMIN' && req.user.role !== 'WARDEN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { title, message, targetRole } = req.body;
        const ann = await prisma.announcement.create({
            data: { title, message, targetRole, authorId: req.user.id }
        });
        res.status(201).json(ann);
    } catch (error) {
        res.status(400).json({ error: 'Failed to create announcement' });
    }
});

// ================= ISSUES (WEBSITE SUPPORT) =================
router.post('/issues', authenticateToken, async (req, res) => {
    try {
        const { title, description } = req.body;
        const issue = await prisma.issue.create({
            data: { title, description, authorId: req.user.id }
        });
        res.status(201).json(issue);
    } catch (error) {
        res.status(400).json({ error: 'Failed to report issue' });
    }
});

router.get('/issues', authenticateToken, async (req, res) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const issues = await prisma.issue.findMany({
            include: { author: { select: { name: true, role: true } } },
            orderBy: { createdAt: 'desc' }
        });
        res.json(issues);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch issues' });
    }
});

router.patch('/issues/:id/status', authenticateToken, async (req, res) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { status } = req.body;
        const issue = await prisma.issue.update({
            where: { id: req.params.id },
            data: { status }
        });
        res.json(issue);
    } catch (error) {
        res.status(400).json({ error: 'Failed to update issue status' });
    }
});

// ================= GUEST REQUESTS =================
router.post('/guest-requests', authenticateToken, async (req, res) => {
    if (req.user.role !== 'GUEST') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { type, purpose, guestName, guestEmail } = req.body;
        const request = await prisma.guestRequest.create({
            data: {
                type, purpose, guestName, guestEmail,
                studentId: req.user.targetStudentId // Pulled from JWT
            }
        });
        res.status(201).json(request);
    } catch (error) {
        res.status(400).json({ error: 'Failed to create guest request' });
    }
});

router.get('/guest-requests', authenticateToken, async (req, res) => {
    try {
        // GUEST: can only view their own requests
        if (req.user.role === 'GUEST') {
            const requests = await prisma.guestRequest.findMany({
                where: { studentId: req.user.targetStudentId },
                orderBy: { createdAt: 'desc' }
            });
            return res.json(requests);
        }
        if (req.user.role === 'STUDENT') return res.status(403).json({ error: 'Unauthorized' });
        const requests = await prisma.guestRequest.findMany({
            include: { student: { select: { name: true, room: { select: { block: true, id: true } } } } },
            orderBy: { createdAt: 'desc' }
        });
        res.json(requests);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch guest requests' });
    }
});

router.patch('/guest-requests/:id/status', authenticateToken, async (req, res) => {
    if (req.user.role !== 'WARDEN' && req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { status } = req.body;
        const reqData = await prisma.guestRequest.update({
            where: { id: req.params.id },
            data: { status }
        });
        res.json(reqData);
    } catch (error) {
        res.status(400).json({ error: 'Failed to update request' });
    }
});

// ================= EXISTING ROUTES (COMPLAINTS/ROOMS/GATEPASSES) =================
router.post('/complaints', authenticateToken, async (req, res) => {
    try {
        const { title, description, category } = req.body;
        const complaint = await prisma.complaint.create({
            data: { title, description, category, studentId: req.user.id }
        });
        res.status(201).json(complaint);
    } catch (error) {
        res.status(400).json({ error: 'Failed to create complaint' });
    }
});

router.get('/complaints', authenticateToken, async (req, res) => {
    try {
        let complaints;
        if (req.user.role === 'STUDENT') {
            complaints = await prisma.complaint.findMany({ where: { studentId: req.user.id }, orderBy: { createdAt: 'desc' } });
        } else {
            complaints = await prisma.complaint.findMany({ include: { student: { select: { name: true, room: true } } }, orderBy: { createdAt: 'desc' } });
        }
        res.json(complaints);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch complaints' });
    }
});

router.patch('/complaints/:id/status', authenticateToken, async (req, res) => {
    if (req.user.role === 'STUDENT') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { status } = req.body;
        const complaint = await prisma.complaint.update({
            where: { id: req.params.id },
            data: { status }
        });
        res.json(complaint);
    } catch (error) {
        res.status(400).json({ error: 'Failed to update status' });
    }
});

router.get('/rooms', authenticateToken, async (req, res) => {
    try {
        const rooms = await prisma.room.findMany({
            include: { occupants: { select: { id: true, name: true, uniqueId: true } } }
        });
        res.json(rooms);
    } catch (err) { res.status(500).json({ error: 'Failed to fetch rooms.' }); }
});

router.post('/admin/rooms/:id/assign', authenticateToken, async (req, res) => {
    if (req.user.role !== 'ADMIN' && req.user.role !== 'WARDEN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { studentId } = req.body;
        const roomId = req.params.id;
        
        // Find if student was previously in another room
        const student = await prisma.user.findUnique({ where: { id: studentId } });
        const oldRoomId = student.roomId;

        // Update user to new room
        await prisma.user.update({
            where: { id: studentId },
            data: { roomId: roomId }
        });

        // Ensure the new room is marked OCCUPIED
        await prisma.room.update({
            where: { id: roomId },
            data: { status: 'OCCUPIED' }
        });

        // If they had an old room, check if it's now empty
        if (oldRoomId && oldRoomId !== roomId) {
            const occupantsLeft = await prisma.user.count({ where: { roomId: oldRoomId } });
            if (occupantsLeft === 0) {
                await prisma.room.update({
                    where: { id: oldRoomId },
                    data: { status: 'VACANT' }
                });
            }
        }

        res.json({ success: true, message: `Assigned successfully to ${roomId}` });
    } catch (error) {
        res.status(500).json({ error: 'Failed to assign room.' });
    }
});

router.post('/admin/rooms/:id/unassign', authenticateToken, async (req, res) => {
    if (req.user.role !== 'ADMIN' && req.user.role !== 'WARDEN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const roomId = req.params.id;
        
        // Unassign all occupants of this room
        await prisma.user.updateMany({
            where: { roomId: roomId },
            data: { roomId: null }
        });

        // Mark room as VACANT
        await prisma.room.update({
            where: { id: roomId },
            data: { status: 'VACANT' }
        });

        res.json({ success: true, message: `Room ${roomId} is now vacant.` });
    } catch (error) {
        res.status(500).json({ error: 'Failed to unassign room.' });
    }
});

router.post('/rooms', authenticateToken, async (req, res) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { id, block, hostelType, roomType, status } = req.body;
        const room = await prisma.room.create({
            data: { id, block, hostelType, roomType, status }
        });
        res.status(201).json(room);
    } catch (error) {
        res.status(400).json({ error: 'Failed to create room' });
    }
});

router.put('/rooms/:id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'WARDEN' && req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { status, hostelType, block, roomType } = req.body;
        const updateData = { status };
        if (req.user.role === 'ADMIN') {
            if (hostelType) updateData.hostelType = hostelType;
            if (block) updateData.block = block;
            if (roomType) updateData.roomType = roomType;
        }
        const room = await prisma.room.update({
            where: { id: req.params.id },
            data: updateData
        });
        res.json(room);
    } catch (error) {
        res.status(400).json({ error: 'Failed to update room' });
    }
});

router.delete('/rooms/:id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        await prisma.room.delete({ where: { id: req.params.id } });
        res.json({ message: 'Room deleted' });
    } catch (error) {
        res.status(400).json({ error: 'Failed to delete room' });
    }
});

// Remove user from room explicitly
router.delete('/rooms/:roomId/occupants/:userId', authenticateToken, async (req, res) => {
    if (req.user.role !== 'WARDEN' && req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        await prisma.user.update({
            where: { id: req.params.userId },
            data: { roomId: null }
        });
        res.json({ message: 'Occupant removed from room' });
    } catch (error) {
        res.status(400).json({ error: 'Failed to unassign student' });
    }
});

// Helper: generate a short unique gateCode
function generateGateCode() {
    const crypto = require('crypto');
    return 'LV-' + crypto.randomBytes(3).toString('hex').toUpperCase();
}

// ================= GATE PASS — UNIFIED LEAVE FLOW =================

router.post('/gatepasses', authenticateToken, async (req, res) => {
    if (req.user.role !== 'STUDENT') return res.status(403).json({ error: 'Only students can request gate passes' });
    try {
        const { purpose, exitTime, toDate } = req.body;
        if (!purpose) return res.status(400).json({ error: 'Reason is required' });
        const fromDate = exitTime ? new Date(exitTime) : new Date(Date.now() + 60 * 60 * 1000);
        const returnDate = toDate ? new Date(toDate) : null;
        const pass = await prisma.gatePass.create({
            data: {
                purpose,
                exitTime: fromDate,
                toDate: returnDate,
                studentId: req.user.id
            }
        });
        res.status(201).json(pass);
    } catch (error) {
        console.error('Gatepass create error:', error);
        res.status(400).json({ error: 'Failed to request gate pass' });
    }
});

router.get('/gatepasses', authenticateToken, async (req, res) => {
    try {
        let passes;
        if (req.user.role === 'STUDENT') {
            passes = await prisma.gatePass.findMany({
                where: { studentId: req.user.id },
                orderBy: { createdAt: 'desc' }
            });
        } else {
            passes = await prisma.gatePass.findMany({
                include: { student: { select: { name: true, uniqueId: true, parentEmail: true, room: true } } },
                orderBy: { createdAt: 'desc' }
            });
        }
        res.json(passes);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch gate passes' });
    }
});

// Warden: approve/deny — on APPROVE, generate gateCode
router.put('/gatepasses/:id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'WARDEN' && req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { status } = req.body;
        const existing = await prisma.gatePass.findUnique({ where: { id: req.params.id }, include: { student: { select: { name: true, email: true } } } });
        if (!existing) return res.status(404).json({ error: 'Gate pass not found' });

        const updateData = { status };
        if (status === 'APPROVED' && !existing.gateCode) {
            updateData.gateCode = generateGateCode();
        }

        const pass = await prisma.gatePass.update({
            where: { id: req.params.id },
            data: updateData
        });

        // Notify student
        if (status === 'APPROVED' || status === 'REJECTED') {
            await prisma.notification.create({
                data: {
                    studentId: existing.studentId,
                    title: `Gate Pass ${status === 'APPROVED' ? 'Approved ✅' : 'Rejected ❌'}`,
                    message: status === 'APPROVED'
                        ? `Your gate pass request has been approved. Your exit code is: ${pass.gateCode}`
                        : `Your gate pass request was rejected by the warden.`
                }
            }).catch(() => {});
        }

        res.json(pass);
    } catch (error) {
        console.error('Gatepass update error:', error);
        res.status(400).json({ error: 'Failed to update gate pass' });
    }
});

// Warden: send gate pass details to student's parent email
router.post('/gatepasses/:id/notify-parent', authenticateToken, async (req, res) => {
    if (req.user.role !== 'WARDEN' && req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const pass = await prisma.gatePass.findUnique({
            where: { id: req.params.id },
            include: { student: { select: { name: true, uniqueId: true, parentEmail: true } } }
        });
        if (!pass) return res.status(404).json({ error: 'Gate pass not found' });
        if (!pass.student.parentEmail) return res.status(400).json({ error: 'Student has no parent email on record' });

        const fromStr = pass.exitTime ? new Date(pass.exitTime).toLocaleString('en-IN') : 'N/A';
        const toStr = pass.toDate ? new Date(pass.toDate).toLocaleString('en-IN') : 'N/A';

        await transporter.sendMail({
            from: process.env.SMTP_FROM || 'noreply@nestara.edu',
            to: pass.student.parentEmail,
            subject: `[Nestara Hostel] Gate Pass Request — ${pass.student.name}`,
            html: `
                <div style="font-family:sans-serif;max-width:520px;margin:auto;border:1px solid #e2e8f0;border-radius:12px;padding:24px;">
                    <h2 style="color:#7c3aed;font-size:18px;margin-bottom:4px;">Nestara Hostel Management</h2>
                    <p style="color:#64748b;font-size:13px;margin-bottom:16px;">Gate Pass Request Notification</p>
                    <hr style="border:none;border-top:1px solid #e2e8f0;margin-bottom:16px;" />
                    <p><strong>Student:</strong> ${pass.student.name} (${pass.student.uniqueId})</p>
                    <p><strong>Reason:</strong> ${pass.purpose}</p>
                    <p><strong>From:</strong> ${fromStr}</p>
                    <p><strong>Expected Return:</strong> ${toStr}</p>
                    <p style="margin-top:20px;color:#64748b;font-size:12px;">Please reply to this email or contact the warden directly to approve or raise concerns. The warden will act based on your response.</p>
                </div>
            `
        });

        await prisma.gatePass.update({ where: { id: pass.id }, data: { parentNotified: true } });
        res.json({ message: 'Email sent to parent.' });
    } catch (error) {
        console.error('Parent notify error:', error);
        res.status(500).json({ error: 'Failed to send email to parent' });
    }
});

// Code Entry — departure OR return timestamp recorder
router.post('/gatepasses/code-entry', authenticateToken, async (req, res) => {
    if (req.user.role !== 'WARDEN' && req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { gateCode } = req.body;
        if (!gateCode) return res.status(400).json({ error: 'Gate code is required' });

        const pass = await prisma.gatePass.findUnique({
            where: { gateCode },
            include: { student: { select: { name: true, uniqueId: true, email: true } } }
        });

        if (!pass) return res.status(404).json({ error: 'Invalid gate code. No matching pass found.' });
        if (pass.status !== 'APPROVED') return res.status(400).json({ error: `Gate pass is ${pass.status} — must be APPROVED to use code.` });

        const now = new Date();

        // First use = departure
        if (!pass.departedAt) {
            const updated = await prisma.gatePass.update({
                where: { id: pass.id },
                data: { departedAt: now }
            });
            return res.json({
                action: 'DEPARTED',
                message: `${pass.student.name} DEPARTED at ${now.toLocaleString('en-IN')}`,
                student: pass.student,
                pass: updated
            });
        }

        // Second use = return
        if (!pass.returnedAt) {
            const penalty = pass.toDate && now > new Date(pass.toDate.getTime() + 12 * 60 * 60 * 1000);
            let penaltyRecord = null;

            const updated = await prisma.gatePass.update({
                where: { id: pass.id },
                data: { returnedAt: now, status: 'USED' }
            });

            if (penalty) {
                penaltyRecord = await prisma.payment.create({
                    data: {
                        title: 'Late Return Penalty',
                        amount: 500,
                        type: 'PENALTY',
                        status: 'PENDING',
                        studentId: pass.studentId,
                        issuedById: req.user.id
                    }
                });
                await prisma.notification.create({
                    data: {
                        studentId: pass.studentId,
                        title: '⚠️ Late Return Penalty — ₹500',
                        message: `You returned more than 12 hours late from your approved leave. A penalty of ₹500 has been added to your account.`
                    }
                }).catch(() => {});
            }

            return res.json({
                action: 'RETURNED',
                message: `${pass.student.name} RETURNED at ${now.toLocaleString('en-IN')}${penalty ? ' — ⚠️ ₹500 late penalty issued' : ''}`,
                penalty: penaltyRecord,
                student: pass.student,
                pass: updated
            });
        }

        return res.status(400).json({ error: 'This gate pass has already been fully used (departed and returned).' });
    } catch (error) {
        console.error('Code entry error:', error);
        res.status(500).json({ error: 'Code entry failed' });
    }
});

// Legacy QR scan (kept for hardware scanner compatibility)
router.post('/gatepasses/scan', authenticateToken, async (req, res) => {
    if (req.user.role !== 'WARDEN' && req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { qrNonce } = req.body;
        if (!qrNonce) return res.status(400).json({ error: 'Scanner input missing.' });
        const gatePass = await prisma.gatePass.findUnique({
            where: { qrNonce },
            include: { student: { select: { name: true, uniqueId: true } } }
        });
        if (!gatePass) return res.status(404).json({ error: 'Invalid Gate Pass QR.' });
        if (gatePass.status === 'USED') return res.status(400).json({ error: 'Gate Pass already used.' });
        if (gatePass.status === 'PENDING') return res.status(400).json({ error: 'Gate Pass not approved yet.' });
        const attendance = await prisma.attendance.create({ data: { studentId: gatePass.studentId } });
        res.json({ message: 'Attendance recorded', student: gatePass.student });
    } catch (error) {
        res.status(500).json({ error: 'Scan failed' });
    }
});

// Warden: update complaint status inline
router.patch('/complaints/:id/status', authenticateToken, async (req, res) => {
    if (req.user.role !== 'WARDEN' && req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { status } = req.body;
        const complaint = await prisma.complaint.update({
            where: { id: req.params.id },
            data: { status }
        });
        res.json(complaint);
    } catch (error) {
        res.status(400).json({ error: 'Failed to update complaint status' });
    }
});

// Warden: verify/reject mess quality check
router.patch('/mess/quality/:id/status', authenticateToken, async (req, res) => {
    if (req.user.role !== 'WARDEN' && req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { status } = req.body;
        const check = await prisma.messQualityCheck.update({
            where: { id: req.params.id },
            data: { status }
        });
        res.json(check);
    } catch (error) {
        res.status(400).json({ error: 'Failed to update quality check status' });
    }
});

router.get('/admin/analytics', authenticateToken, async (req, res) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const students = await prisma.user.count({ where: { role: 'STUDENT' }});
        const wardens = await prisma.user.count({ where: { role: 'WARDEN' }});
        const roomsOccupied = await prisma.room.count({ where: { status: 'OCCUPIED' }});
        const openComplaints = await prisma.complaint.count({ where: { status: 'OPEN' }});
        res.json({ students, wardens, roomsOccupied, openComplaints });
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch analytics' });
    }
});

router.post('/chat', authenticateToken, async (req, res) => {
    try {
        const { query } = req.body;
        let contextData = {};

        if (req.user.role === 'ADMIN') {
            contextData.stats = {
                students: await prisma.user.count({ where: { role: 'STUDENT' }}),
                wardens: await prisma.user.count({ where: { role: 'WARDEN' }}),
                openComplaints: await prisma.complaint.count({ where: { status: 'OPEN' }})
            };
        } else if (req.user.role === 'WARDEN') {
            contextData.students = await prisma.user.findMany({ where: { role: 'STUDENT' }, select: { name: true, roomId: true } });
            contextData.complaints = await prisma.complaint.findMany({ where: { status: 'OPEN' }, select: { title: true, category: true, student: { select: { name: true } } } });
        } else {
            contextData.user = await prisma.user.findUnique({ where: { id: req.user.id }, select: { name: true, room: true } });
            contextData.complaints = await prisma.complaint.findMany({ where: { studentId: req.user.id } });
            contextData.gatepasses = await prisma.gatePass.findMany({ where: { studentId: req.user.id } });
        }

        const aiResponse = await fetch('http://127.0.0.1:8000/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query, role: req.user.role, context: JSON.stringify(contextData) })
        });

        if (!aiResponse.ok) throw new Error('AI Service unavailable');
        const aiData = await aiResponse.json();
        
        res.json({ answer: aiData.answer });
    } catch (error) {
        res.status(500).json({ error: 'Chatbot failed to process request.' });
    }
});

// ================= PAYMENTS =================
router.post('/admin/payments/generate-fees', authenticateToken, async (req, res) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { deadline } = req.body;
        const students = await prisma.user.findMany({
            where: { role: 'STUDENT', roomId: { not: null } },
            include: { room: true }
        });

        const roomRates = {
            AC_2: 150000,
            NAC_2: 120000,
            AC_4: 110000,
            NAC_4: 90000,
            AC_6: 80000,
            NAC_6: 65000
        };

        const paymentPromises = students.map(student => {
            const amount = roomRates[student.room.roomType] || 100000;
            
            if (student.parentEmail) {
                transporter.sendMail({
                    from: process.env.SMTP_FROM || 'noreply@nestara.com',
                    to: student.parentEmail,
                    subject: 'Nestara Semester Fee Intimation',
                    text: `Dear Parent,\n\nThis is an automated intimation that a semester fee of ₹${amount} has been generated for your ward ${student.name} (${student.uniqueId}). Please arrange for the payment by ${new Date(deadline).toLocaleDateString()}.\n\nRegards,\nNestara Admin`
                }).catch(e => console.log(`[Dev Notice] SMTP Failed for fee intimation to ${student.parentEmail}`));
            }

            return prisma.$transaction([
                prisma.payment.create({
                    data: {
                        title: `Semester Fee (${student.room.roomType.replace('_', ' ')})`,
                        amount,
                        type: 'FEE',
                        studentId: student.id,
                        issuedById: req.user.id,
                        deadline: deadline ? new Date(deadline) : null
                    }
                }),
                prisma.notification.create({
                    data: {
                        studentId: student.id,
                        title: 'New Fee Generated',
                        message: `A new semester fee of ₹${amount} has been generated for your assigned room.`
                    }
                })
            ]);
        });

        await Promise.all(paymentPromises);
        res.json({ message: `Successfully generated fees for ${students.length} students.` });
    } catch (error) {
        res.status(500).json({ error: 'Failed to generate fees' });
    }
});

router.post('/payments', authenticateToken, async (req, res) => {
    if (req.user.role === 'STUDENT' || req.user.role === 'GUEST') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { title, amount, type, studentId } = req.body;
        
        // Admins can issue GUEST_HOUSE, Wardens can issue PENALTY
        if (type === 'GUEST_HOUSE' && req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Only admins can issue Guest House bills.' });
        if (type === 'PENALTY' && req.user.role !== 'WARDEN' && req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized to issue penalties.' });

        const payment = await prisma.payment.create({
            data: { title, amount: parseFloat(amount), type, studentId, issuedById: req.user.id }
        });
        await prisma.notification.create({
            data: {
                studentId,
                title: 'New Payment Issued',
                message: `A new ${type} payment of ₹${amount} has been issued to your account.`
            }
        });
        res.status(201).json(payment);
    } catch (error) {
        res.status(400).json({ error: 'Failed to issue payment' });
    }
});

router.get('/payments', authenticateToken, async (req, res) => {
    try {
        let payments;
        if (req.user.role === 'STUDENT') {
            payments = await prisma.payment.findMany({ 
                where: { studentId: req.user.id },
                include: { issuedBy: { select: { name: true, role: true } } },
                orderBy: { createdAt: 'desc' }
            });
        } else {
            payments = await prisma.payment.findMany({
                include: { 
                    student: { select: { name: true, uniqueId: true } },
                    issuedBy: { select: { name: true, role: true } }
                },
                orderBy: { createdAt: 'desc' }
            });
        }
        res.json(payments);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch payments' });
    }
});

router.patch('/payments/:id/status', authenticateToken, async (req, res) => {
    if (req.user.role !== 'ADMIN' && req.user.role !== 'WARDEN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { status } = req.body;
        const payment = await prisma.payment.update({
            where: { id: req.params.id },
            data: { status }
        });
        await prisma.notification.create({
            data: {
                studentId: payment.studentId,
                title: 'Payment Status Updated',
                message: `Your payment "${payment.title}" status has been updated to ${status}.`
            }
        });
        res.json(payment);
    } catch (error) {
        res.status(400).json({ error: 'Failed to update payment status' });
    }
});

router.post('/payments/:id/pay', authenticateToken, async (req, res) => {
    if (req.user.role !== 'STUDENT') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const payment = await prisma.payment.update({
            where: { id: req.params.id },
            data: { status: 'PAID', paidAt: new Date() }
        });
        await prisma.notification.create({
            data: {
                studentId: req.user.id,
                title: 'Payment Successful',
                message: `Your payment of ₹${payment.amount} for "${payment.title}" was successful.`
            }
        });
        res.json(payment);
    } catch (error) {
        res.status(400).json({ error: 'Payment failed' });
    }
});

// ================= ML ATTENDANCE & CORRECTIONS =================
router.post('/attendance/scan', authenticateToken, async (req, res) => {
    if (req.user.role !== 'WARDEN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { imageBase64 } = req.body;
        const students = await prisma.user.findMany({
            where: { role: 'STUDENT', faceEncoding: { not: null } },
            select: { id: true, faceEncoding: true }
        });
        
        const knownEncodings = students.map(s => ({
            studentId: s.id,
            encoding: JSON.parse(s.faceEncoding)
        }));
        
        const aiRes = await fetch('http://127.0.0.1:8000/verify-face', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ image_base64: imageBase64, known_encodings: knownEncodings })
        });
        
        const aiData = await aiRes.json();
        if (aiData.match) {
            const student = await prisma.user.findUnique({ where: { id: aiData.studentId } });
            
            const activeVacation = await prisma.gatePass.findFirst({
                where: { 
                    studentId: student.id, 
                    status: 'APPROVED', 
                    entryTime: null,
                    purpose: { startsWith: 'Vacation: ' }
                }
            });

            if (activeVacation) {
                await prisma.gatePass.update({
                    where: { id: activeVacation.id },
                    data: { entryTime: new Date(), status: 'USED' }
                });
                return res.json({ action: 'VACATION_ENDED', message: `Welcome back, ${student.name}! Vacation ended.`, student: { id: student.id, name: student.name, uniqueId: student.uniqueId } });
            }

            return res.json({ action: 'IDENTIFIED', message: `Matched: ${student.name}`, student: { id: student.id, name: student.name, uniqueId: student.uniqueId } });
        } else {
            return res.status(400).json({ error: aiData.error || 'Face not recognized.' });
        }
    } catch (error) {
        res.status(500).json({ error: 'Attendance scan failed.' });
    }
});

router.post('/attendance/mark-regular', authenticateToken, async (req, res) => {
    if (req.user.role !== 'WARDEN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { studentId } = req.body;
        await prisma.attendance.create({ data: { studentId } });
        res.json({ success: true, message: 'Regular attendance marked successfully.' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to mark regular attendance.' });
    }
});

router.post('/attendance/vacation', authenticateToken, async (req, res) => {
    if (req.user.role !== 'WARDEN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { studentId, destination } = req.body;
        await prisma.gatePass.create({
            data: { 
                studentId, 
                purpose: `Vacation: ${destination}`, 
                exitTime: new Date(), 
                status: 'APPROVED' 
            }
        });
        res.json({ success: true, message: 'Vacation leave recorded successfully.' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to record vacation leave.' });
    }
});

router.get('/attendance', authenticateToken, async (req, res) => {
    try {
        let query = { orderBy: { timestamp: 'desc' }, take: 100, include: { student: { select: { name: true, uniqueId: true } } } };
        if (req.user.role === 'STUDENT') {
            query.where = { studentId: req.user.id };
        }
        const attendances = await prisma.attendance.findMany(query);
        res.json(attendances);
    } catch(err) { res.status(500).json({ error: 'Failed to fetch attendance.' }); }
});

router.post('/attendance/correct', authenticateToken, async (req, res) => {
    if (req.user.role !== 'WARDEN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { studentId, newTimestamp, reason } = req.body;
        const correction = await prisma.attendanceCorrection.create({
            data: { studentId, wardenId: req.user.id, newTimestamp: new Date(newTimestamp), reason }
        });
        res.status(201).json(correction);
    } catch(err) { res.status(400).json({ error: 'Failed to submit correction request.' }); }
});

router.get('/attendance/corrections', authenticateToken, async (req, res) => {
    if (req.user.role !== 'ADMIN' && req.user.role !== 'WARDEN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const corrections = await prisma.attendanceCorrection.findMany({
            include: { 
                student: { select: { name: true, uniqueId: true } },
                warden: { select: { name: true } }
            },
            orderBy: { createdAt: 'desc' }
        });
        res.json(corrections);
    } catch(err) { res.status(500).json({ error: 'Failed to fetch corrections.' }); }
});

router.patch('/admin/attendance-corrections/:id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { status } = req.body; // APPROVED or DENIED
        const correction = await prisma.attendanceCorrection.update({
            where: { id: req.params.id },
            data: { status }
        });
        
        if (status === 'APPROVED') {
            await prisma.attendance.create({
                data: { studentId: correction.studentId, timestamp: correction.newTimestamp }
            });
        }
        await prisma.notification.create({
            data: {
                studentId: correction.studentId,
                title: 'Attendance Correction',
                message: `Your attendance correction request has been ${status}.`
            }
        });
        res.json(correction);
    } catch(err) { res.status(400).json({ error: 'Failed to process correction.' }); }
});

router.get('/notifications', authenticateToken, async (req, res) => {
    try {
        const notifications = await prisma.notification.findMany({
            where: { studentId: req.user.id },
            orderBy: { createdAt: 'desc' }
        });
        res.json(notifications);
    } catch(err) { res.status(500).json({ error: 'Failed to fetch notifications.' }); }
});

router.patch('/notifications/:id/read', authenticateToken, async (req, res) => {
    try {
        const notification = await prisma.notification.update({
            where: { id: req.params.id },
            data: { isRead: true }
        });
        res.json(notification);
    } catch(err) { res.status(400).json({ error: 'Failed to update notification.' }); }
});// ================= DASHBOARD AGGREGATION =================
router.get('/dashboard/student', authenticateToken, async (req, res) => {
    try {
        const [user, complaints, announcements, payments, attendance, notifications, messMenu, gatepasses] = await Promise.all([
            prisma.user.findUnique({ where: { id: req.user.id }, include: { room: { include: { hostel: true } } } }),
            prisma.complaint.findMany({ where: { studentId: req.user.id } }),
            prisma.announcement.findMany({ where: { OR: [{ targetRole: 'ALL' }, { targetRole: 'STUDENT' }] }, include: { author: { select: { name: true, role: true } } }, orderBy: { createdAt: 'desc' } }),
            prisma.payment.findMany({ where: { studentId: req.user.id } }),
            prisma.attendance.findMany({ where: { studentId: req.user.id }, orderBy: { timestamp: 'desc' }, take: 30 }),
            prisma.notification.findMany({ where: { studentId: req.user.id }, orderBy: { createdAt: 'desc' }, take: 10 }),
            prisma.messMenu.findMany({ orderBy: { createdAt: 'asc' } }),
            prisma.gatePass.findMany({ where: { studentId: req.user.id }, orderBy: { createdAt: 'desc' } })
        ]);
        res.json({ user, complaints, announcements, payments, attendance, notifications, messMenu, gatepasses });
    } catch (err) { 
        console.error("Student dashboard error:", err);
        res.status(500).json({ error: 'Failed to aggregate student dashboard' }); 
    }
});

router.get('/dashboard/warden', authenticateToken, async (req, res) => {
    try {
        const [user, rooms, complaints, students, gatepasses, announcements, guestRequests, payments, attendance, corrections, messMenu, qualityChecks] = await Promise.all([
            prisma.user.findUnique({ where: { id: req.user.id }, include: { assignedHostel: true } }),
            prisma.room.findMany({ include: { occupants: { select: { id: true, name: true, uniqueId: true } }, hostel: true } }),
            prisma.complaint.findMany({ include: { student: { select: { name: true, uniqueId: true } } }, orderBy: { createdAt: 'desc' } }),
            prisma.user.findMany({ where: { role: 'STUDENT' }, include: { room: { include: { hostel: true } } } }),
            prisma.gatePass.findMany({ include: { student: { select: { name: true, uniqueId: true, room: { select: { id: true, block: true, hostel: { select: { name: true } } } } } } }, orderBy: { createdAt: 'desc' } }),
            prisma.announcement.findMany({ include: { author: { select: { name: true, role: true } } }, orderBy: { createdAt: 'desc' } }),
            prisma.guestRequest.findMany({ include: { student: { select: { name: true } } } }),
            prisma.payment.findMany({ include: { student: { select: { name: true, uniqueId: true } }, issuedBy: { select: { name: true } } } }),
            prisma.attendance.findMany({ include: { student: { select: { name: true, uniqueId: true } } }, orderBy: { timestamp: 'desc' }, take: 100 }),
            prisma.attendanceCorrection.findMany({ include: { warden: { select: { name: true } }, student: { select: { name: true } } }, orderBy: { createdAt: 'desc' } }),
            prisma.messMenu.findMany({ orderBy: { createdAt: 'asc' } }),
            prisma.messQualityCheck.findMany({ include: { contractor: { select: { name: true } } }, orderBy: { date: 'desc' } })
        ]);
        res.json({ user, rooms, complaints, students, gatepasses, announcements, guestRequests, payments, attendance, corrections, messMenu, qualityChecks });
    } catch (err) { 
        console.error("Warden dashboard error:", err);
        res.status(500).json({ error: 'Failed to aggregate warden dashboard' }); 
    }
});

router.get('/dashboard/admin', authenticateToken, async (req, res) => {
    try {
        const [user, users, rooms, complaints, payments, announcements, issues, guestRequests, gatepasses, attendance, corrections, hostels] = await Promise.all([
            prisma.user.findUnique({ where: { id: req.user.id } }),
            prisma.user.findMany({ include: { room: { include: { hostel: true } }, assignedHostel: true } }),
            prisma.room.findMany({ include: { occupants: { select: { id: true, name: true, uniqueId: true } }, hostel: true } }),
            prisma.complaint.findMany({ include: { student: { select: { name: true, uniqueId: true } } } }),
            prisma.payment.findMany({ include: { student: { select: { name: true, uniqueId: true } }, issuedBy: { select: { name: true } } } }),
            prisma.announcement.findMany({ include: { author: { select: { name: true, role: true } } }, orderBy: { createdAt: 'desc' } }),
            prisma.issue.findMany({ include: { author: { select: { name: true, role: true } } }, orderBy: { createdAt: 'desc' } }),
            prisma.guestRequest.findMany({ include: { student: { select: { name: true } } } }),
            prisma.gatePass.findMany({ include: { student: { select: { name: true, uniqueId: true } } } }),
            prisma.attendance.findMany({ include: { student: { select: { name: true, uniqueId: true } } }, orderBy: { timestamp: 'desc' }, take: 50 }),
            prisma.attendanceCorrection.findMany({ include: { warden: { select: { name: true } }, student: { select: { name: true } } }, orderBy: { createdAt: 'desc' } }),
            prisma.hostel.findMany({ include: { rooms: true, wardens: { select: { id: true, name: true, uniqueId: true } } }, orderBy: { type: 'asc' } })
        ]);
        
        const totalFees = payments.reduce((acc, p) => acc + (p.status === 'PAID' ? p.amount : 0), 0);
        const pendingFees = payments.reduce((acc, p) => acc + (p.status !== 'PAID' ? p.amount : 0), 0);

        const setupStats = {
            students: {
                total: users.filter(u => u.role === 'STUDENT').length,
                completed: users.filter(u => u.role === 'STUDENT' && u.password !== null).length,
                pending: users.filter(u => u.role === 'STUDENT' && u.password === null).length,
            },
            wardens: {
                total: users.filter(u => u.role === 'WARDEN').length,
                completed: users.filter(u => u.role === 'WARDEN' && u.password !== null).length,
                pending: users.filter(u => u.role === 'WARDEN' && u.password === null).length,
            },
            contractors: {
                total: users.filter(u => u.role === 'MESS_CONTRACTOR').length,
                completed: users.filter(u => u.role === 'MESS_CONTRACTOR' && u.password !== null).length,
                pending: users.filter(u => u.role === 'MESS_CONTRACTOR' && u.password === null).length,
            },
        };

        const roomStats = [
            { name: 'Occupied', value: rooms.filter(r => r.status === 'OCCUPIED').length, color: '#10b981' },
            { name: 'Vacant', value: rooms.filter(r => r.status === 'VACANT').length, color: '#6366f1' },
            { name: 'Maintenance', value: rooms.filter(r => r.status === 'MAINTENANCE').length, color: '#f59e0b' },
        ];

        const complaintStats = {
            open: complaints.filter(c => c.status === 'OPEN').length,
            inProgress: complaints.filter(c => c.status === 'IN_PROGRESS' || c.status === 'ASSIGNED').length,
            resolved: complaints.filter(c => c.status === 'RESOLVED' || c.status === 'CLOSED').length,
            total: complaints.length,
        };

        const issueStats = {
            notSolved: issues.filter(i => i.status === 'PENDING').length,
            solved: issues.filter(i => i.status === 'RESOLVED').length,
            spam: issues.filter(i => i.status === 'SPAM').length,
            total: issues.length,
        };

        const gatepassStats = {
            pending: gatepasses.filter(g => g.status === 'PENDING').length,
            approved: gatepasses.filter(g => g.status === 'APPROVED').length,
            used: gatepasses.filter(g => g.status === 'USED').length,
            total: gatepasses.length,
        };

        const analytics = {
            students: setupStats.students.total,
            wardens: setupStats.wardens.total,
            contractors: setupStats.contractors.total,
            totalFees,
            pendingFees,
            openComplaints: complaintStats.open,
            roomsOccupied: roomStats[0].value,
            setupStats,
            roomStats,
            complaintStats,
            issueStats,
            gatepassStats,
            totalPayments: payments.length,
            paidPayments: payments.filter(p => p.status === 'PAID').length,
        };
        
        res.json({ user, users, rooms, complaints, payments, announcements, issues, guestRequests, gatepasses, attendance, corrections, analytics, hostels });
    } catch (err) { 
        console.error("Admin dashboard error:", err);
        res.status(500).json({ error: 'Failed to aggregate admin dashboard' }); 
    }
});

// ================= HOSTEL ROUTES =================
router.get('/hostels', authenticateToken, async (req, res) => {
    try {
        const hostels = await prisma.hostel.findMany({
            include: { rooms: true, wardens: { select: { id: true, name: true, uniqueId: true } } },
            orderBy: [{ type: 'asc' }, { block: 'asc' }]
        });
        res.json(hostels);
    } catch (err) { res.status(500).json({ error: 'Failed to fetch hostels' }); }
});

router.put('/hostels/:id/assign-warden', authenticateToken, async (req, res) => {
    const { wardenId } = req.body;
    try {
        // Remove from previous hostel
        await prisma.user.updateMany({ where: { assignedHostelId: req.params.id }, data: { assignedHostelId: null } });
        // Assign new warden
        const updated = await prisma.user.update({ where: { id: wardenId }, data: { assignedHostelId: req.params.id } });
        res.json(updated);
    } catch (err) { res.status(500).json({ error: 'Failed to assign warden to hostel' }); }
});

// ================= PAYMENT ACTION =================
router.post('/payments/:id/pay', authenticateToken, async (req, res) => {
    try {
        const payment = await prisma.payment.update({
            where: { id: req.params.id },
            data: { status: 'PAID' }
        });
        await prisma.notification.create({
            data: {
                studentId: payment.studentId,
                title: 'Payment Successful',
                message: `Your payment of ₹${payment.amount} for ${payment.title} was successful.`
            }
        });
        res.json(payment);
    } catch (err) { res.status(400).json({ error: 'Failed to process payment' }); }
});

// ================= DELETE ANNOUNCEMENT =================
router.delete('/announcements/:id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const ann = await prisma.announcement.findUnique({ where: { id: req.params.id } });
        if (!ann) return res.status(404).json({ error: 'Not found' });
        
        // Find notifications that might have been spawned (by title matching or just delete the announcement)
        // Since we didn't spawn notifications, we just need to delete the announcement.
        // Wait, the user specifically said: "from notification box of students as well delete"
        // This implies that notifications WERE created, or maybe the user is referring to the announcement showing up as a notification?
        // Let's delete notifications that have the same title as the announcement just in case.
        await prisma.notification.deleteMany({
            where: { title: ann.title }
        });
        
        await prisma.announcement.delete({ where: { id: req.params.id } });
        res.json({ success: true });
    } catch (err) { res.status(400).json({ error: 'Failed to delete announcement' }); }
});

// ================= MESS MANAGEMENT =================
router.post('/mess/menu', authenticateToken, async (req, res) => {
    if (req.user.role !== 'MESS_CONTRACTOR' && req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const menu = await prisma.messMenu.create({ data: req.body });
        res.json(menu);
    } catch(err) { res.status(500).json({ error: 'Failed to create menu' }); }
});

router.put('/mess/menu/:id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'MESS_CONTRACTOR' && req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const menu = await prisma.messMenu.update({ where: { id: req.params.id }, data: req.body });
        res.json(menu);
    } catch(err) { res.status(500).json({ error: 'Failed to update menu' }); }
});

router.get('/mess/menu', authenticateToken, async (req, res) => {
    try {
        const menu = await prisma.messMenu.findMany({ orderBy: { createdAt: 'asc' } });
        res.json(menu);
    } catch(err) { res.status(500).json({ error: 'Failed to fetch menu' }); }
});

router.post('/mess/quality', authenticateToken, async (req, res) => {
    if (req.user.role !== 'MESS_CONTRACTOR') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { kitchenImageUrl, checklistItems } = req.body;
        const quality = await prisma.messQualityCheck.create({
            data: { contractorId: req.user.id, kitchenImageUrl, checklistItems }
        });
        res.json(quality);
    } catch(err) { res.status(500).json({ error: 'Failed to submit quality check' }); }
});

router.put('/mess/quality/:id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'WARDEN' && req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const { status } = req.body;
        const quality = await prisma.messQualityCheck.update({ where: { id: req.params.id }, data: { status } });
        res.json(quality);
    } catch(err) { res.status(500).json({ error: 'Failed to update quality check status' }); }
});

router.get('/dashboard/contractor', authenticateToken, async (req, res) => {
    if (req.user.role !== 'MESS_CONTRACTOR') return res.status(403).json({ error: 'Unauthorized' });
    try {
        const [menu, qualityChecks] = await Promise.all([
            prisma.messMenu.findMany(),
            prisma.messQualityCheck.findMany({ where: { contractorId: req.user.id }, orderBy: { date: 'desc' } })
        ]);
        res.json({ menu, qualityChecks });
    } catch (err) { res.status(500).json({ error: 'Failed to aggregate contractor dashboard' }); }
});

module.exports = router;
