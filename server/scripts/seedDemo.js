import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import {
  User,
  Department,
  Subject,
  Faculty,
  Student,
  SubjectAssignment,
  Attendance,
  Announcement,
  Feedback,
} from '../models/index.js';
import {
  ANNOUNCEMENT_AUDIENCE,
  ATTENDANCE_STATUS,
  FEEDBACK_STATUS,
  ROLES,
  SESSIONS,
  STUDENT_STATUS,
  SUBJECT_TYPES,
  USER_STATUS,
} from '../utils/constants.js';

const seedDemo = async () => {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    console.error('ERROR: MONGO_URI is not set.');
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB. Seeding demo data...');

  // 1. Independent Admin
  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@smartcampus.edu').toLowerCase();
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    admin = await User.create({
      name: 'System Administrator',
      email: adminEmail,
      passwordHash: await User.hashPassword(process.env.ADMIN_PASSWORD || 'Admin@12345'),
      role: ROLES.ADMIN,
      status: USER_STATUS.ACTIVE,
    });
  }

  // 2. Departments
  const deptCSE =
    (await Department.findOne({ code: 'CSE' })) ||
    (await Department.create({
      code: 'CSE',
      name: 'Computer Science & Engineering',
      description: 'Software engineering, AI, algorithms, and systems.',
    }));

  const deptECE =
    (await Department.findOne({ code: 'ECE' })) ||
    (await Department.create({
      code: 'ECE',
      name: 'Electronics & Communication',
      description: 'Embedded systems, VLSI, and signal processing.',
    }));

  // 3. Subjects
  const subjDefs = [
    { code: 'CS301', name: 'Data Structures & Algorithms', departmentId: deptCSE._id, credits: 4, semester: 3, type: SUBJECT_TYPES.THEORY },
    { code: 'CS302', name: 'Database Management Systems', departmentId: deptCSE._id, credits: 4, semester: 3, type: SUBJECT_TYPES.THEORY },
    { code: 'CS303L', name: 'DBMS Lab', departmentId: deptCSE._id, credits: 2, semester: 3, type: SUBJECT_TYPES.LAB },
    { code: 'EC201', name: 'Digital Circuits', departmentId: deptECE._id, credits: 4, semester: 3, type: SUBJECT_TYPES.THEORY },
  ];
  const subjects = {};
  for (const s of subjDefs) {
    subjects[s.code] =
      (await Subject.findOne({ code: s.code })) || (await Subject.create(s));
  }

  // 4. Faculty
  const facDefs = [
    {
      facultyId: 'FAC-101',
      name: 'Dr. Ananya Sharma',
      email: 'ananya@smartcampus.edu',
      phone: '9876543210',
      departmentId: deptCSE._id,
      designation: 'Associate Professor',
    },
    {
      facultyId: 'FAC-102',
      name: 'Prof. Rajesh Nair',
      email: 'rajesh@smartcampus.edu',
      phone: '9876543211',
      departmentId: deptCSE._id,
      designation: 'Assistant Professor',
    },
  ];
  const faculties = {};
  for (const f of facDefs) {
    let existing = await Faculty.findOne({ facultyId: f.facultyId });
    if (!existing) {
      let user = await User.findOne({ email: f.email });
      if (!user) {
        user = await User.create({
          name: f.name,
          email: f.email,
          passwordHash: await User.hashPassword('Faculty@123'),
          role: ROLES.FACULTY,
          status: USER_STATUS.ACTIVE,
        });
      }
      existing = await Faculty.create({ ...f, userId: user._id });
    }
    faculties[f.facultyId] = existing;
  }

  // 5. Students
  const stuDefs = [
    { studentId: '2025CSE001', name: 'Aarav Mehta', email: 'aarav@smartcampus.edu', phone: '9000000001', departmentId: deptCSE._id, classGroup: 'CSE', section: 'A', academicYear: '2025-26', batch: '2025-2029' },
    { studentId: '2025CSE002', name: 'Diya Kulkarni', email: 'diya@smartcampus.edu', phone: '9000000002', departmentId: deptCSE._id, classGroup: 'CSE', section: 'A', academicYear: '2025-26', batch: '2025-2029' },
    { studentId: '2025CSE003', name: 'Kabir Verma', email: 'kabir@smartcampus.edu', phone: '9000000003', departmentId: deptCSE._id, classGroup: 'CSE', section: 'A', academicYear: '2025-26', batch: '2025-2029' },
    { studentId: '2025CSE004', name: 'Sneha Reddy', email: 'sneha@smartcampus.edu', phone: '9000000004', departmentId: deptCSE._id, classGroup: 'CSE', section: 'A', academicYear: '2025-26', batch: '2025-2029' },
  ];
  const students = [];
  for (const st of stuDefs) {
    let existing = await Student.findOne({ studentId: st.studentId });
    if (!existing) {
      let user = await User.findOne({ email: st.email });
      if (!user) {
        user = await User.create({
          name: st.name,
          email: st.email,
          passwordHash: await User.hashPassword('Student@123'),
          role: ROLES.STUDENT,
          status: USER_STATUS.ACTIVE,
        });
      }
      existing = await Student.create({
        ...st,
        userId: user._id,
        status: STUDENT_STATUS.ENROLLED,
      });
    }
    students.push(existing);
  }

  // 6. Subject Assignments
  const assignDefs = [
    { facultyId: faculties['FAC-101']._id, subjectId: subjects['CS301']._id, classGroup: 'CSE', section: 'A', academicYear: '2025-26' },
    { facultyId: faculties['FAC-102']._id, subjectId: subjects['CS302']._id, classGroup: 'CSE', section: 'A', academicYear: '2025-26' },
    { facultyId: faculties['FAC-102']._id, subjectId: subjects['CS303L']._id, classGroup: 'CSE', section: 'A', academicYear: '2025-26' },
  ];
  for (const a of assignDefs) {
    const exists = await SubjectAssignment.findOne({
      subjectId: a.subjectId,
      classGroup: a.classGroup,
      section: a.section,
      academicYear: a.academicYear,
    });
    if (!exists) {
      await SubjectAssignment.create(a);
    }
  }

  // 7. Sample Attendance (1 recent session within 48h, 1 older session > 48h)
  const existingAttCount = await Attendance.countDocuments();
  if (existingAttCount === 0) {
    const recentSession = new Date(Date.now() - 4 * 60 * 60 * 1000);
    recentSession.setUTCMinutes(0, 0, 0);

    const oldSession = new Date(Date.now() - 72 * 60 * 60 * 1000);
    oldSession.setUTCMinutes(0, 0, 0);

    const statusesRecent = [
      ATTENDANCE_STATUS.PRESENT,
      ATTENDANCE_STATUS.PRESENT,
      ATTENDANCE_STATUS.LATE,
      ATTENDANCE_STATUS.ABSENT,
    ];
    const statusesOld = [
      ATTENDANCE_STATUS.PRESENT,
      ATTENDANCE_STATUS.ABSENT,
      ATTENDANCE_STATUS.PRESENT,
      ATTENDANCE_STATUS.LEAVE,
    ];

    const docs = [];
    students.forEach((stu, i) => {
      docs.push({
        studentId: stu._id,
        subjectId: subjects['CS301']._id,
        classGroup: 'CSE',
        section: 'A',
        academicYear: '2025-26',
        sessionDateTime: recentSession,
        session: SESSIONS.FN,
        status: statusesRecent[i],
        markedBy: faculties['FAC-101']._id,
        markedAt: recentSession,
      });
      docs.push({
        studentId: stu._id,
        subjectId: subjects['CS301']._id,
        classGroup: 'CSE',
        section: 'A',
        academicYear: '2025-26',
        sessionDateTime: oldSession,
        session: SESSIONS.AN,
        status: statusesOld[i],
        markedBy: faculties['FAC-101']._id,
        markedAt: oldSession,
      });
    });
    await Attendance.insertMany(docs);
  }

  // 8. Sample Announcements
  const annCount = await Announcement.countDocuments();
  if (annCount === 0) {
    await Announcement.insertMany([
      {
        title: 'Welcome to SmartCampus ERP — Academic Year 2025–26',
        body: 'All students and faculty can now track subject-wise attendance, announcements, and anonymous feedback through the portal.',
        audience: ANNOUNCEMENT_AUDIENCE.ALL,
        targetIds: [],
        createdBy: admin._id,
        pinned: true,
      },
      {
        title: 'CSE Department Internal Assessment Schedule',
        body: 'Internal Assessment I for semester 3 CSE students will begin next Monday. Please ensure minimum 75% attendance.',
        audience: ANNOUNCEMENT_AUDIENCE.DEPARTMENT,
        targetIds: [deptCSE._id.toString()],
        createdBy: admin._id,
        pinned: false,
      },
    ]);
  }

  // 9. Sample Anonymous Feedback
  const fbCount = await Feedback.countDocuments();
  if (fbCount === 0) {
    await Feedback.insertMany([
      {
        category: 'Library',
        message: 'Could we extend the digital library reading room hours during exam weeks?',
        status: FEEDBACK_STATUS.REVIEWED,
      },
      {
        category: 'Infrastructure',
        message: 'Lab 2 projector flickers occasionally during afternoon sessions.',
        status: FEEDBACK_STATUS.PENDING,
      },
    ]);
  }

  console.log('Demo seed complete!');
  console.log('--- Demo Credentials ---');
  console.log(`Admin:   ${adminEmail} / ${process.env.ADMIN_PASSWORD || 'Admin@12345'}`);
  console.log('Faculty: ananya@smartcampus.edu / Faculty@123');
  console.log('Student: aarav@smartcampus.edu / Student@123');

  await mongoose.disconnect();
};

seedDemo().catch((err) => {
  console.error('Demo seed failed:', err.message);
  process.exit(1);
});
