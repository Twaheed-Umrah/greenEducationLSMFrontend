export const site = {
  name: "Green Education",
  tagline: "Learn Today, Build Tomorrow",
  description:
    "A modern LMS for students, teachers, and administrators with courses, assessments, payments, and certificates.",
};

export const navLinks = [
  { label: "Home", href: "/" },
  { label: "Courses", href: "/courses" },
  { label: "Projects", href: "/projects" },
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export const courseImages = {
  autocad:
    "https://images.pexels.com/photos/3862379/pexels-photo-3862379.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  sketchup:
    "https://images.pexels.com/photos/28456458/pexels-photo-28456458.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  rendering:
    "https://images.pexels.com/photos/33747726/pexels-photo-33747726.png?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  ai: "https://images.pexels.com/photos/41390019/pexels-photo-41390019.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  interior:
    "https://images.pexels.com/photos/28456461/pexels-photo-28456461.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  architecture:
    "https://images.pexels.com/photos/28976800/pexels-photo-28976800.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  classroom:
    "https://images.pexels.com/photos/8199137/pexels-photo-8199137.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
  teacher:
    "https://images.pexels.com/photos/5212666/pexels-photo-5212666.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200",
};

export const instructorImages = [
  "https://images.pexels.com/photos/7752811/pexels-photo-7752811.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
  "https://images.pexels.com/photos/16160869/pexels-photo-16160869.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
  "https://images.pexels.com/photos/7752805/pexels-photo-7752805.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
];

export const featuredProjects = [
  { title: "Residential Floor Plan", category: "AutoCAD", image: courseImages.autocad },
  { title: "Living Room Interior", category: "SketchUp", image: courseImages.sketchup },
  { title: "Exterior Visualization", category: "3D Rendering", image: courseImages.architecture },
  { title: "Product Photography", category: "Photography", image: courseImages.classroom },
  { title: "AI Content Creation", category: "ChatGPT & AI", image: courseImages.ai },
];

export type Course = {
  id: string;
  slug: string;
  title: string;
  category: string;
  level: "Beginner" | "Intermediate" | "Advanced";
  instructor: string;
  rating: number;
  reviews: number;
  students: number;
  duration: string;
  lectures: number;
  price: number;
  originalPrice?: number;
  image: string;
  description: string;
  progress?: number;
  tag?: string;
};

export const courses: Course[] = [
  {
    id: "c1",
    slug: "autocad-masterclass",
    title: "AutoCAD Masterclass: Drafting to Professional Plans",
    category: "AutoCAD",
    level: "Beginner",
    instructor: "Saad Shamzz",
    rating: 4.8,
    reviews: 1240,
    students: 8500,
    duration: "30+ Hours",
    lectures: 86,
    price: 49,
    originalPrice: 99,
    image: courseImages.autocad,
    description:
      "Learn 2D drafting and industry-standard tools to build real-world technical drawings.",
    progress: 56,
    tag: "Bestseller",
  },
  {
    id: "c2",
    slug: "sketchup-interior-design",
    title: "SketchUp for Interior Design & 3D Modeling",
    category: "SketchUp",
    level: "Intermediate",
    instructor: "Ayesha Khan",
    rating: 4.7,
    reviews: 980,
    students: 6200,
    duration: "25+ Hours",
    lectures: 64,
    price: 59,
    originalPrice: 109,
    image: courseImages.sketchup,
    description:
      "Model, design, and bring your ideas to life in 3D with practical interior projects.",
    progress: 34,
    tag: "Popular",
  },
  {
    id: "c3",
    slug: "3d-rendering-visualization",
    title: "3D Rendering & Architectural Visualization",
    category: "3D Rendering",
    level: "Advanced",
    instructor: "Daniel Brooks",
    rating: 4.9,
    reviews: 760,
    students: 4100,
    duration: "28+ Hours",
    lectures: 72,
    price: 69,
    originalPrice: 129,
    image: courseImages.rendering,
    description:
      "Create realistic interiors, materials, lighting, and photoreal renders for clients.",
    progress: 12,
  },
  {
    id: "c4",
    slug: "chatgpt-ai-productivity",
    title: "ChatGPT & AI for Creativity and Productivity",
    category: "AI & Tech",
    level: "Beginner",
    instructor: "Mina Patel",
    rating: 4.8,
    reviews: 2100,
    students: 15000,
    duration: "15+ Hours",
    lectures: 48,
    price: 39,
    originalPrice: 79,
    image: courseImages.ai,
    description:
      "Prompting, AI tools, and workflows to boost your learning and real project output.",
    progress: 12,
  },
  {
    id: "c5",
    slug: "photography-composition",
    title: "Photography Fundamentals: Camera, Light & Composition",
    category: "Photography",
    level: "Beginner",
    instructor: "Liam Carter",
    rating: 4.6,
    reviews: 540,
    students: 3200,
    duration: "12+ Hours",
    lectures: 40,
    price: 29,
    originalPrice: 59,
    image: courseImages.classroom,
    description:
      "Master camera basics, composition, lighting, and editing for stunning visuals.",
  },
];

export const studentCourses = courses.slice(0, 3).map((c, i) => ({
  ...c,
  progress: [56, 34, 12][i],
}));

export const upcomingClasses = [
  {
    id: "l1",
    title: "AutoCAD – Live Practice Session",
    course: "AutoCAD",
    date: "28 Oct",
    time: "10:00 AM - 11:30 AM",
    status: "Live",
  },
  {
    id: "l2",
    title: "SketchUp Materials & Lighting Workshop",
    course: "SketchUp",
    date: "30 Oct",
    time: "02:00 PM - 03:15 PM",
    status: "Upcoming",
  },
];

export const announcements = [
  {
    id: "a1",
    title: "New Course: Web Development",
    time: "2 days ago",
    detail: "A complete frontend-to-deployment track is now live.",
  },
  {
    id: "a2",
    title: "Assignment 2 (SketchUp) is now live",
    time: "3 days ago",
    detail: "Submit your living room layout before the due date.",
  },
  {
    id: "a3",
    title: "Platform maintenance on 30 Oct 2026",
    time: "5 days ago",
    detail: "Scheduled maintenance from 1:00 AM to 3:00 AM UTC.",
  },
];

export const stats = [
  { label: "Enrolled Courses", value: "3", icon: "BookOpen" },
  { label: "Completed Lessons", value: "8", icon: "CheckCircle2" },
  { label: "Certificates", value: "0", icon: "Award" },
  { label: "Learning Streak", value: "2 days", icon: "Flame" },
];
