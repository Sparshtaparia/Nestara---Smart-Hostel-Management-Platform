const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
    // 1. Clear existing data
    await prisma.oTP.deleteMany({});
    await prisma.messQualityCheck.deleteMany({});
    await prisma.messMenu.deleteMany({});
    await prisma.notification.deleteMany({});
    await prisma.payment.deleteMany({});
    await prisma.guestRequest.deleteMany({});
    await prisma.issue.deleteMany({});
    await prisma.announcement.deleteMany({});
    await prisma.complaint.deleteMany({});
    await prisma.gatePass.deleteMany({});
    await prisma.attendance.deleteMany({});
    await prisma.attendanceCorrection.deleteMany({});
    await prisma.user.deleteMany({});
    await prisma.room.deleteMany({});
    await prisma.hostel.deleteMany({});
    console.log('🧹 Cleared all existing records.');

    // 2. Create Hostels: 5 Male (A-E) + 3 Female (A-C)
    const maleBlocks   = ['A', 'B', 'C', 'D', 'E'];
    const femaleBlocks = ['A', 'B', 'C'];

    const maleHostels = await Promise.all(
        maleBlocks.map(block => prisma.hostel.create({
            data: { name: `Boys Hostel ${block}`, block, type: 'MALE' }
        }))
    );
    const femaleHostels = await Promise.all(
        femaleBlocks.map(block => prisma.hostel.create({
            data: { name: `Girls Hostel ${block}`, block, type: 'FEMALE' }
        }))
    );
    console.log(`✅ Created ${maleHostels.length + femaleHostels.length} Hostels (5 Male + 3 Female).`);

    // Hostel map for easy access
    const hm = {}; // e.g. hm['MALE_A'], hm['FEMALE_A']
    maleHostels.forEach(h   => { hm[`MALE_${h.block}`]   = h; });
    femaleHostels.forEach(h => { hm[`FEMALE_${h.block}`] = h; });

    // 3. Create Rooms (2 per hostel = 16 rooms total)
    //    Naming: <hostelInitial><block>-<room#>  e.g. BHA-101, GHA-101
    const roomsData = [];
    const hostelRoomMap = {}; // hostelId -> [roomIds]

    const roomConfigs = [
        { key: 'MALE_A',   prefix: 'BHA', type: 'BOYS',  roomType: 'AC_2'  },
        { key: 'MALE_B',   prefix: 'BHB', type: 'BOYS',  roomType: 'NAC_2' },
        { key: 'MALE_C',   prefix: 'BHC', type: 'BOYS',  roomType: 'AC_4'  },
        { key: 'MALE_D',   prefix: 'BHD', type: 'BOYS',  roomType: 'NAC_4' },
        { key: 'MALE_E',   prefix: 'BHE', type: 'BOYS',  roomType: 'AC_6'  },
        { key: 'FEMALE_A', prefix: 'GHA', type: 'GIRLS', roomType: 'AC_2'  },
        { key: 'FEMALE_B', prefix: 'GHB', type: 'GIRLS', roomType: 'NAC_2' },
        { key: 'FEMALE_C', prefix: 'GHC', type: 'GIRLS', roomType: 'AC_4'  },
    ];

    for (const cfg of roomConfigs) {
        const hostel = hm[cfg.key];
        hostelRoomMap[hostel.id] = [];
        for (let r = 1; r <= 2; r++) {
            const id = `${cfg.prefix}-${r}01`;
            roomsData.push({
                id,
                block: hostel.block,
                hostelType: cfg.type,
                roomType: cfg.roomType,
                status: 'VACANT',
                hostelId: hostel.id,
            });
            hostelRoomMap[hostel.id].push(id);
        }
    }
    await prisma.room.createMany({ data: roomsData });
    console.log(`✅ Created ${roomsData.length} Rooms (2 per hostel).`);

    // 4. Create Admin
    const adminPassword = await bcrypt.hash('admin@123', 10);
    await prisma.user.create({
        data: {
            email: 'sparshtaparia2005@gmail.com',
            name: 'Sparsh Taparia (Admin)',
            password: adminPassword,
            role: 'ADMIN',
        }
    });
    console.log('✅ Created Admin.');

    // 5. Create 5 Students — 3 male, 2 female, assigned to rooms
    const studentRooms = [
        { hostelKey: 'MALE_A',   room: 0, hostelType: 'BOYS'  },
        { hostelKey: 'MALE_B',   room: 0, hostelType: 'BOYS'  },
        { hostelKey: 'MALE_C',   room: 0, hostelType: 'BOYS'  },
        { hostelKey: 'FEMALE_A', room: 0, hostelType: 'GIRLS' },
        { hostelKey: 'FEMALE_B', room: 0, hostelType: 'GIRLS' },
    ];
    for (let i = 0; i < 5; i++) {
        const cfg = studentRooms[i];
        const hostel = hm[cfg.hostelKey];
        const roomId = hostelRoomMap[hostel.id][cfg.room];
        await prisma.user.create({
            data: {
                email: `student${i + 1}@university.edu`,
                name: `Student ${i + 1}`,
                role: 'STUDENT',
                uniqueId: `23BCE000${i + 1}`,
                hostelType: cfg.hostelType,
                parentEmail: `parent${i + 1}@gmail.com`,
                password: null, // PENDING ACTIVATION
                roomId,
            }
        });
        // Mark room as occupied
        await prisma.room.update({ where: { id: roomId }, data: { status: 'OCCUPIED' } });
    }
    console.log('✅ Created 5 Students assigned to rooms.');

    // 6. Create 5 Wardens — assigned to specific hostels
    const wardenHostels = ['MALE_A', 'MALE_B', 'MALE_C', 'FEMALE_A', 'FEMALE_B'];
    for (let i = 0; i < 5; i++) {
        const hostel = hm[wardenHostels[i]];
        await prisma.user.create({
            data: {
                email: `warden${i + 1}@university.edu`,
                name: `Warden ${i + 1}`,
                role: 'WARDEN',
                uniqueId: `WRD00${i + 1}`,
                hostelType: hostel.type === 'MALE' ? 'BOYS' : 'GIRLS',
                parentEmail: `wardenparent${i + 1}@gmail.com`,
                password: null, // PENDING ACTIVATION
                assignedHostelId: hostel.id,
            }
        });
    }
    console.log('✅ Created 5 Wardens assigned to hostels.');

    // 7. Create 3 Mess Contractors
    for (let i = 1; i <= 3; i++) {
        await prisma.user.create({
            data: {
                email: `contractor${i}@university.edu`,
                name: `Mess Contractor ${i}`,
                role: 'MESS_CONTRACTOR',
                uniqueId: `CTR00${i}`,
                hostelType: i % 2 === 0 ? 'GIRLS' : 'BOYS',
                password: null, // PENDING ACTIVATION
            }
        });
    }
    console.log('✅ Created 3 Mess Contractors.');

    console.log('\n🎉 Seeding Complete!');
    console.log('📋 Hostels: Boys A-E, Girls A-C');
    console.log('📋 Rooms: 2 per hostel (16 total)');
    console.log('📋 Students: 5 (3 Boys + 2 Girls) — pending activation');
    console.log('📋 Wardens: 5 (assigned to hostels) — pending activation');
    console.log('📋 Contractors: 3 — pending activation');
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
