/**
 * CampusHub - Student Management System
 * Structured Mock Data Store
 *
 * Designed as an API-ready data contract so each entity collection can be
 * cleanly swapped with fetch() REST endpoints (GET, POST, PUT, DELETE).
 */

const mockData = {
    adminProfile: {
        name: "Dr. Arvind Kulkarni",
        email: "arvind.kulkarni@campushub.edu.in",
        role: "Academic Dean & Super Admin",
        initials: "AK",
        lastLogin: "Today, 09:15 AM"
    },

    academicSettings: {
        minAttendancePercent: 75,
        passingMarks: 40,
        academicYear: "2026-27",
        semester: "Odd Semester"
    },

    // KPI baseline offsets allow realistic college scale (1,240 students, 42 subjects)
    // while dynamically reflecting additions/deletions in the current session.
    kpiBaselines: {
        studentOffset: 1222, // 18 detailed records + 1222 = 1,240 initial total
        subjectOffset: 24    // 18 detailed records + 24 = 42 initial total
    },

    departments: [
        {
            id: "DEPT-CSE",
            code: "CSE",
            name: "Computer Science & Engineering",
            hod: "Prof. Rajeshwari Nair",
            enrolledCount: 340,
            color: "#4F46E5",
            softBg: "#EDE9FE"
        },
        {
            id: "DEPT-IT",
            code: "IT",
            name: "Information Technology",
            hod: "Dr. Vikramaditya Rao",
            enrolledCount: 245,
            color: "#0284C7",
            softBg: "#E0F2FE"
        },
        {
            id: "DEPT-ECE",
            code: "ECE",
            name: "Electronics & Communication",
            hod: "Dr. Meenakshi Sundaram",
            enrolledCount: 230,
            color: "#059669",
            softBg: "#DCFCE7"
        },
        {
            id: "DEPT-ME",
            code: "ME",
            name: "Mechanical Engineering",
            hod: "Prof. Harshvardhan Deshmukh",
            enrolledCount: 195,
            color: "#D97706",
            softBg: "#FFEDD5"
        },
        {
            id: "DEPT-AIDS",
            code: "AIDS",
            name: "AI & Data Science",
            hod: "Dr. Nandini Subramanian",
            enrolledCount: 135,
            color: "#7C3AED",
            softBg: "#F3E8FF"
        },
        {
            id: "DEPT-CE",
            code: "CE",
            name: "Civil Engineering",
            hod: "Prof. Sanjay Chatterjee",
            enrolledCount: 95,
            color: "#0D9488",
            softBg: "#CCFBF1"
        }
    ],

    subjects: [
        { id: "SUB-CS301", code: "CS301", name: "Data Structures & Algorithms", department: "CSE", year: "2nd Year", credits: 4 },
        { id: "SUB-CS302", code: "CS302", name: "Database Management Systems", department: "CSE", year: "2nd Year", credits: 4 },
        { id: "SUB-CS501", code: "CS501", name: "Operating Systems", department: "CSE", year: "3rd Year", credits: 4 },
        { id: "SUB-CS701", code: "CS701", name: "Distributed Cloud Systems", department: "CSE", year: "4th Year", credits: 3 },
        { id: "SUB-CS101", code: "CS101", name: "Programming in C & Python", department: "CSE", year: "1st Year", credits: 4 },

        { id: "SUB-IT201", code: "IT201", name: "Web Engineering & UI Systems", department: "IT", year: "2nd Year", credits: 4 },
        { id: "SUB-IT304", code: "IT304", name: "Computer Networks & Security", department: "IT", year: "3rd Year", credits: 4 },
        { id: "SUB-IT402", code: "IT402", name: "Enterprise Software Architecture", department: "IT", year: "4th Year", credits: 3 },
        { id: "SUB-IT102", code: "IT102", name: "Discrete Mathematics", department: "IT", year: "1st Year", credits: 4 },

        { id: "SUB-EC201", code: "EC201", name: "Digital Logic & Microprocessors", department: "ECE", year: "2nd Year", credits: 4 },
        { id: "SUB-EC305", code: "EC305", name: "VLSI Chip Design", department: "ECE", year: "3rd Year", credits: 4 },
        { id: "SUB-EC401", code: "EC401", name: "Embedded IoT Systems", department: "ECE", year: "4th Year", credits: 3 },

        { id: "SUB-ME202", code: "ME202", name: "Engineering Thermodynamics", department: "ME", year: "2nd Year", credits: 4 },
        { id: "SUB-ME303", code: "ME303", name: "Fluid Mechanics & Machinery", department: "ME", year: "3rd Year", credits: 4 },
        { id: "SUB-ME404", code: "ME404", name: "CAD/CAM & Robotics", department: "ME", year: "4th Year", credits: 3 },

        { id: "SUB-AI301", code: "AI301", name: "Machine Learning Foundations", department: "AIDS", year: "3rd Year", credits: 4 },
        { id: "SUB-AI201", code: "AI201", name: "Probability & Statistical Modelling", department: "AIDS", year: "2nd Year", credits: 4 },

        { id: "SUB-CE201", code: "CE201", name: "Structural Mechanics", department: "CE", year: "2nd Year", credits: 4 }
    ],

    students: [
        {
            id: "24CSE101",
            name: "Aarav Sharma",
            email: "aarav.sharma@campushub.edu.in",
            phone: "9876543210",
            department: "CSE",
            year: "3rd Year",
            admissionDate: "2024-08-12",
            attendanceRate: 92
        },
        {
            id: "24CSE104",
            name: "Ananya Iyer",
            email: "ananya.iyer@campushub.edu.in",
            phone: "9820114589",
            department: "CSE",
            year: "3rd Year",
            admissionDate: "2024-08-12",
            attendanceRate: 96
        },
        {
            id: "25CSE208",
            name: "Rohan Malhotra",
            email: "rohan.malhotra@campushub.edu.in",
            phone: "9911234567",
            department: "CSE",
            year: "2nd Year",
            admissionDate: "2025-08-05",
            attendanceRate: 84
        },
        {
            id: "25CSE215",
            name: "Diya Menon",
            email: "diya.menon@campushub.edu.in",
            phone: "9845098123",
            department: "CSE",
            year: "2nd Year",
            admissionDate: "2025-08-06",
            attendanceRate: 91
        },
        {
            id: "23CSE042",
            name: "Kabir Verma",
            email: "kabir.verma@campushub.edu.in",
            phone: "9765432109",
            department: "CSE",
            year: "4th Year",
            admissionDate: "2023-08-18",
            attendanceRate: 78
        },
        {
            id: "26CSE309",
            name: "Ishita Banerjee",
            email: "ishita.banerjee@campushub.edu.in",
            phone: "9830123456",
            department: "CSE",
            year: "1st Year",
            admissionDate: "2026-08-03",
            attendanceRate: 94
        },
        {
            id: "25IT112",
            name: "Siddharth Joshi",
            email: "siddharth.joshi@campushub.edu.in",
            phone: "9823456781",
            department: "IT",
            year: "2nd Year",
            admissionDate: "2025-08-05",
            attendanceRate: 89
        },
        {
            id: "24IT087",
            name: "Kavya Krishnan",
            email: "kavya.krishnan@campushub.edu.in",
            phone: "9840112233",
            department: "IT",
            year: "3rd Year",
            admissionDate: "2024-08-14",
            attendanceRate: 93
        },
        {
            id: "26IT204",
            name: "Arjun Reddy",
            email: "arjun.reddy@campushub.edu.in",
            phone: "9949012345",
            department: "IT",
            year: "1st Year",
            admissionDate: "2026-08-04",
            attendanceRate: 87
        },
        {
            id: "24ECE056",
            name: "Priya Patel",
            email: "priya.patel@campushub.edu.in",
            phone: "9825098765",
            department: "ECE",
            year: "3rd Year",
            admissionDate: "2024-08-11",
            attendanceRate: 90
        },
        {
            id: "25ECE118",
            name: "Aditya Deshpande",
            email: "aditya.deshpande@campushub.edu.in",
            phone: "9822045678",
            department: "ECE",
            year: "2nd Year",
            admissionDate: "2025-08-07",
            attendanceRate: 72
        },
        {
            id: "23ECE019",
            name: "Sneha Kulkarni",
            email: "sneha.kulkarni@campushub.edu.in",
            phone: "9860123987",
            department: "ECE",
            year: "4th Year",
            admissionDate: "2023-08-16",
            attendanceRate: 86
        },
        {
            id: "25ME074",
            name: "Vikram Singhania",
            email: "vikram.singhania@campushub.edu.in",
            phone: "9810987654",
            department: "ME",
            year: "2nd Year",
            admissionDate: "2025-08-08",
            attendanceRate: 82
        },
        {
            id: "24ME031",
            name: "Neha Choudhary",
            email: "neha.choudhary@campushub.edu.in",
            phone: "9789012345",
            department: "ME",
            year: "3rd Year",
            admissionDate: "2024-08-15",
            attendanceRate: 88
        },
        {
            id: "23ME012",
            name: "Pranav Tiwari",
            email: "pranav.tiwari@campushub.edu.in",
            phone: "9893045612",
            department: "ME",
            year: "4th Year",
            admissionDate: "2023-08-19",
            attendanceRate: 74
        },
        {
            id: "24AIDS021",
            name: "Meera Nair",
            email: "meera.nair@campushub.edu.in",
            phone: "9847011229",
            department: "AIDS",
            year: "3rd Year",
            admissionDate: "2024-08-10",
            attendanceRate: 95
        },
        {
            id: "25AIDS048",
            name: "Devansh Gupta",
            email: "devansh.gupta@campushub.edu.in",
            phone: "9818765432",
            department: "AIDS",
            year: "2nd Year",
            admissionDate: "2025-08-09",
            attendanceRate: 85
        },
        {
            id: "25CE063",
            name: "Riya Deshmukh",
            email: "riya.deshmukh@campushub.edu.in",
            phone: "9823198765",
            department: "CE",
            year: "2nd Year",
            admissionDate: "2025-08-11",
            attendanceRate: 89
        }
    ],

    // Marks map keyed by `${studentId}::${subjectCode}`
    // Both midSem and endSem are out of 100
    marks: {
        "24CSE101::CS501": { midSem: 84, endSem: 88 },
        "24CSE104::CS501": { midSem: 92, endSem: 94 },
        "25CSE208::CS301": { midSem: 74, endSem: 79 },
        "25CSE208::CS302": { midSem: 71, endSem: 76 },
        "25CSE215::CS301": { midSem: 88, endSem: 91 },
        "25CSE215::CS302": { midSem: 85, endSem: 87 },
        "23CSE042::CS701": { midSem: 68, endSem: 72 },
        "26CSE309::CS101": { midSem: 89, endSem: 93 },
        "25IT112::IT201": { midSem: 82, endSem: 86 },
        "24IT087::IT304": { midSem: 90, endSem: 88 },
        "26IT204::IT102": { midSem: 76, endSem: 81 },
        "24ECE056::EC305": { midSem: 83, endSem: 85 },
        "25ECE118::EC201": { midSem: 52, endSem: 58 },
        "23ECE019::EC401": { midSem: 79, endSem: 84 },
        "25ME074::ME202": { midSem: 75, endSem: 78 },
        "24ME031::ME303": { midSem: 81, endSem: 84 },
        "23ME012::ME404": { midSem: 36, endSem: 42 },
        "24AIDS021::AI301": { midSem: 94, endSem: 95 },
        "25AIDS048::AI201": { midSem: 77, endSem: 82 },
        "25CE063::CE201": { midSem: 80, endSem: 83 }
    },

    attendanceHistory: [
        {
            id: "ATT-1001",
            date: "2026-12-14",
            department: "CSE",
            subjectCode: "CS501",
            subjectName: "Operating Systems",
            records: [
                { studentId: "24CSE101", studentName: "Aarav Sharma", status: "Present" },
                { studentId: "24CSE104", studentName: "Ananya Iyer", status: "Present" }
            ]
        },
        {
            id: "ATT-1002",
            date: "2026-12-13",
            department: "CSE",
            subjectCode: "CS301",
            subjectName: "Data Structures & Algorithms",
            records: [
                { studentId: "25CSE208", studentName: "Rohan Malhotra", status: "Present" },
                { studentId: "25CSE215", studentName: "Diya Menon", status: "Present" }
            ]
        },
        {
            id: "ATT-1003",
            date: "2026-12-12",
            department: "ECE",
            subjectCode: "EC201",
            subjectName: "Digital Logic & Microprocessors",
            records: [
                { studentId: "25ECE118", studentName: "Aditya Deshpande", status: "Absent" }
            ]
        },
        {
            id: "ATT-1004",
            date: "2026-12-11",
            department: "ME",
            subjectCode: "ME303",
            subjectName: "Fluid Mechanics & Machinery",
            records: [
                { studentId: "24ME031", studentName: "Neha Choudhary", status: "Present" }
            ]
        }
    ],

    // Chart Series for Dashboard Enrollment & Performance Overview
    overviewSeries: {
        labels: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
        enrollmentIndex: [74, 82, 86, 89, 93, 96],
        performanceAvg: [71, 74, 76, 75, 78, 81],
        attendanceAvg: [84, 86, 85, 87, 88, 89]
    },

    recentActivities: [
        {
            id: "ACT-1",
            title: "Marks updated for CS301",
            detail: "2nd Year CSE Mid-Sem & End-Sem evaluation published",
            time: "18 mins ago",
            type: "marks"
        },
        {
            id: "ACT-2",
            title: "New student added",
            detail: "Ishita Banerjee (26CSE309) enrolled in 1st Year CSE",
            time: "1 hour ago",
            type: "student"
        },
        {
            id: "ACT-3",
            title: "Attendance submitted for CS501",
            detail: "100% attendance recorded for morning lecture",
            time: "3 hours ago",
            type: "attendance"
        },
        {
            id: "ACT-4",
            title: "Subject credits verified",
            detail: "AI301 Machine Learning Foundations approved by BoS",
            time: "Yesterday",
            type: "subject"
        }
    ],

    academicEvents: {
        "2026-12-14": "Odd Semester Practical Viva & Lab Evaluation",
        "2026-12-18": "Internal Assessment Marks Lock Deadline",
        "2026-12-22": "Department Board of Studies Review",
        "2026-12-28": "Winter Tech Symposium Registration Closes"
    },

    notifications: [
        {
            id: "NOTIF-1",
            title: "2 students below 75% attendance",
            time: "10 mins ago",
            unread: true
        },
        {
            id: "NOTIF-2",
            title: "CS301 mark sheet ready for review",
            time: "45 mins ago",
            unread: true
        },
        {
            id: "NOTIF-3",
            title: "Semester calendar updated for Dec 2026",
            time: "2 hours ago",
            unread: false
        }
    ]
};
