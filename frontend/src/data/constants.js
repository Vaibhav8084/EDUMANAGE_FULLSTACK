export const THEME_KEY = 'edumanage_theme';
export const SETTINGS_KEY = 'edumanage_settings';

export const DEPARTMENTS = [
  'Computer Science',
  'Data Science & AI',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Business Administration',
  'Design & Digital Media',
];

export const COURSES_BY_DEPARTMENT = {
  'Computer Science': [
    'B.Tech Computer Science',
    'B.Sc Software Engineering',
    'M.Tech Distributed Systems',
  ],
  'Data Science & AI': [
    'B.Sc Data Science',
    'B.Tech Artificial Intelligence',
    'M.Sc Machine Learning',
  ],
  'Electrical Engineering': [
    'B.Tech Electrical & Electronics',
    'B.Tech Embedded Systems',
    'M.Tech Power Systems',
  ],
  'Mechanical Engineering': [
    'B.Tech Mechanical Engineering',
    'B.Tech Robotics & Automation',
    'M.Tech Thermal Engineering',
  ],
  'Business Administration': [
    'BBA Business Analytics',
    'BBA Finance & Strategy',
    'MBA Technology Management',
  ],
  'Design & Digital Media': [
    'B.Des Product & UX Design',
    'B.Des Interaction Design',
    'M.Des Visual Communication',
  ],
};

export const GENDERS = ['Male', 'Female', 'Non-binary', 'Prefer not to say'];

export const ACADEMIC_YEARS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Postgraduate',
];

export const SEMESTERS = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8',
];

export const STUDENT_STATUSES = ['Active', 'Inactive', 'Graduated'];

export const STATUS_STYLES = {
  Active:
    'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/25',
  Inactive:
    'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/25',
  Graduated:
    'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-600/20 dark:bg-indigo-500/10 dark:text-indigo-400 dark:ring-indigo-500/25',
};

export const AVATAR_GRADIENTS = [
  'from-indigo-500 to-violet-600',
  'from-violet-500 to-purple-600',
  'from-blue-500 to-indigo-600',
  'from-sky-500 to-cyan-600',
  'from-emerald-500 to-teal-600',
  'from-rose-500 to-pink-600',
];

export const DEFAULT_SETTINGS = {
  adminName: 'Aarav Mehta',
  adminRole: 'Academic Registrar',
  institutionName: 'EduManage Institute of Technology',
  pageSize: 6,
};
