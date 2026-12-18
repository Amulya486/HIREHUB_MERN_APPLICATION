// Fills the database with sample data. Run: npm run seed
// Warning: this deletes ALL existing HireHub data first.
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./models/User');
const Company = require('./models/Company');
const Job = require('./models/Job');
const Application = require('./models/Application');
const SavedJob = require('./models/SavedJob');
const Report = require('./models/Report');

const PASSWORD = 'Test@123'; // password for all sample seekers and recruiters

// A very small valid PDF, used as the sample resume.
const SAMPLE_PDF = `%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 144]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj
4 0 obj<</Length 44>>stream
BT /F1 18 Tf 40 70 Td (Sample Resume) Tj ET
endstream endobj
5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj
trailer<</Root 1 0 R>>
%%EOF
`;

function createSampleResume() {
  const dir = path.join(__dirname, '..', 'uploads', 'resumes');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'sample-resume.pdf'), SAMPLE_PDF);
  return '/uploads/resumes/sample-resume.pdf';
}

async function seed() {
  await connectDB(process.env.MONGO_URI);

  await Promise.all([
    User.deleteMany({}),
    Company.deleteMany({}),
    Job.deleteMany({}),
    Application.deleteMany({}),
    SavedJob.deleteMany({}),
    Report.deleteMany({}),
  ]);

  const resumeUrl = createSampleResume();

  // Users (create one by one so the password is hashed by the model)
  await User.create({
    name: 'HireHub Admin',
    email: process.env.ADMIN_EMAIL || 'admin@hirehub.com',
    password: process.env.ADMIN_PASSWORD || 'Admin@123',
    role: 'admin',
  });
  const recruiter1 = await User.create({ name: 'Priya Sharma', email: 'priya@technova.com', password: PASSWORD, role: 'recruiter', phone: '9876543210' });
  const recruiter2 = await User.create({ name: 'Rahul Verma', email: 'rahul@greenleaf.com', password: PASSWORD, role: 'recruiter' });
  const seeker1 = await User.create({
    name: 'Ananya Reddy', email: 'ananya@example.com', password: PASSWORD, role: 'seeker',
    skills: ['React', 'JavaScript', 'Node.js'], experience: 0, resumeUrl,
  });
  const seeker2 = await User.create({
    name: 'Karthik Rao', email: 'karthik@example.com', password: PASSWORD, role: 'seeker',
    skills: ['Python', 'SQL'], experience: 2, resumeUrl,
  });

  // Companies
  const techNova = await Company.create({
    name: 'TechNova Solutions', website: 'https://technova.example.com', location: 'Hyderabad',
    description: 'A product company building web and mobile apps for small businesses.', recruiter: recruiter1._id,
  });
  const greenLeaf = await Company.create({
    name: 'GreenLeaf Analytics', location: 'Bengaluru',
    description: 'Data analytics services for retail and healthcare.', recruiter: recruiter2._id,
  });

  const job = (data, company, recruiter) => ({ ...data, company: company._id, recruiter: recruiter._id });
  const jobs = await Job.insertMany([
    job({ title: 'Frontend Developer (React)', description: 'Build responsive user interfaces with React and work with the backend team on REST APIs.', skills: ['React', 'JavaScript', 'CSS'], location: 'Hyderabad', jobType: 'Full-time', salaryMin: 400000, salaryMax: 600000, experience: 0 }, techNova, recruiter1),
    job({ title: 'MERN Stack Intern', description: 'Six-month internship working on our MERN stack products. Good chance of a full-time offer.', skills: ['MongoDB', 'Express', 'React', 'Node.js'], location: 'Hyderabad', jobType: 'Internship', salaryMin: 180000, salaryMax: 240000, experience: 0 }, techNova, recruiter1),
    job({ title: 'Backend Developer (Node.js)', description: 'Design and build REST APIs with Node.js, Express and MongoDB. Write tests and review code.', skills: ['Node.js', 'Express', 'MongoDB'], location: 'Remote', jobType: 'Full-time', salaryMin: 700000, salaryMax: 1000000, experience: 2 }, techNova, recruiter1),
    job({ title: 'Data Analyst', description: 'Clean and analyse data with SQL and Python, and build dashboards for clients.', skills: ['SQL', 'Python', 'Excel'], location: 'Bengaluru', jobType: 'Full-time', salaryMin: 500000, salaryMax: 800000, experience: 1 }, greenLeaf, recruiter2),
    job({ title: 'Python Developer (Part-time)', description: 'Part-time role writing Python scripts to automate reports. Flexible hours.', skills: ['Python'], location: 'Remote', jobType: 'Part-time', salaryMin: 200000, salaryMax: 300000, experience: 1 }, greenLeaf, recruiter2),
    job({ title: 'QA Tester (Contract)', description: 'Three-month contract to test our analytics web app manually and write test cases.', skills: ['Testing', 'Jira'], location: 'Bengaluru', jobType: 'Contract', salaryMin: 300000, salaryMax: 400000, experience: 0, status: 'Closed' }, greenLeaf, recruiter2),
  ]);

  await Application.insertMany([
    { job: jobs[0]._id, applicant: seeker1._id, resumeUrl, coverLetter: 'I have built two React projects and would love to join TechNova.', status: 'Shortlisted' },
    { job: jobs[1]._id, applicant: seeker1._id, resumeUrl, status: 'Applied' },
    { job: jobs[3]._id, applicant: seeker2._id, resumeUrl, status: 'Under Review' },
  ]);

  await SavedJob.create({ user: seeker1._id, job: jobs[2]._id });

  console.log('Sample data added:');
  console.log(`  Admin:      ${process.env.ADMIN_EMAIL || 'admin@hirehub.com'} / ${process.env.ADMIN_PASSWORD || 'Admin@123'}`);
  console.log(`  Recruiters: priya@technova.com, rahul@greenleaf.com / ${PASSWORD}`);
  console.log(`  Seekers:    ananya@example.com, karthik@example.com / ${PASSWORD}`);

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seeding failed:', err.message);
  process.exit(1);
});
