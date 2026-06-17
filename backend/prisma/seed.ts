import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const categories = [
  { name: 'Frontend', description: 'HTML, CSS, JavaScript, and frontend frameworks' },
  { name: 'Backend', description: 'Server-side programming, APIs, and databases' },
  { name: 'Full Stack', description: 'Combined frontend and backend development' },
  { name: 'Java', description: 'Java programming language and ecosystem' },
  { name: 'Python', description: 'Python programming language and ecosystem' },
  { name: 'React', description: 'React library and its ecosystem' },
  { name: 'Node.js', description: 'Node.js runtime and backend JavaScript' },
  { name: 'DevOps', description: 'CI/CD, infrastructure, and deployment' },
  { name: 'System Design', description: 'Architecture, scalability, and distributed systems' },
  { name: 'HR', description: 'Behavioral and situational questions' },
]

async function main() {
  for (const category of categories) {
    await prisma.category.upsert({
      where: { name: category.name },
      update: {},
      create: category,
    })
  }
  console.log('Categories seeded successfully')
}

main().catch(console.error).finally(() => prisma.$disconnect())
