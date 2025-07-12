const bcrypt = require("bcrypt");
const { v4: uuidv4 } = require("uuid");

async function createUsers() {
  const users = [
    {
      name: "Admin Principal",
      email: "eumandoadmin@ssesmt.com",
      password: "Qw{3}c4nQuiel8bB",
      type: "master"
    },
    {
      name: "Admin Central", 
      email: "admincentral@ssesmt.com",
      password: "ribeiroeyW@*50gwf3\"",
      type: "admin"
    },
    {
      name: "Gestão Admin",
      email: "gestao.admin@ssesmt.com", 
      password: "cqUsYsilva10)3-6\\",
      type: "admin"
    }
  ];

  for (const user of users) {
    const hashedPassword = await bcrypt.hash(user.password, 10);
    const userId = uuidv4();
    
    console.log(`INSERT INTO "Users" (id, name, email, password, type, "createdAt", "updatedAt") VALUES ('${userId}', '${user.name}', '${user.email}', '${hashedPassword}', '${user.type}', NOW(), NOW());`);
  }
}

createUsers().catch(console.error);
