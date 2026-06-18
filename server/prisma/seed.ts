import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const hash = (pw: string) => bcrypt.hash(pw, 10);

  // --- Admin ---
  const admin = await prisma.user.upsert({
    where: { email: "admin@market.test" },
    update: {},
    create: {
      email: "admin@market.test",
      name: "Platform Admin",
      role: "ADMIN",
      passwordHash: await hash("admin123"),
    },
  });

  // --- Categories ---
  const cats = [
    { name: "Home Cleaning", slug: "home-cleaning" },
    { name: "Appliance Repair", slug: "appliance-repair" },
    { name: "Beauty & Wellness", slug: "beauty-wellness" },
    { name: "Plumbing", slug: "plumbing" },
    { name: "Electrical", slug: "electrical" },
  ];
  const categories: Record<string, string> = {};
  for (const c of cats) {
    const cat = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: c,
    });
    categories[c.slug] = cat.id;
  }

  // --- Vendors (approved tenants) ---
  async function makeVendor(email: string, name: string, businessName: string) {
    const user = await prisma.user.upsert({
      where: { email },
      update: {},
      create: {
        email,
        name,
        role: "VENDOR",
        passwordHash: await hash("vendor123"),
        vendorProfile: { create: { businessName, approved: true, bio: `${businessName} — trusted local pros.` } },
      },
      include: { vendorProfile: true },
    });
    return user.vendorProfile!;
  }

  const sparkle = await makeVendor("sparkle@market.test", "Sparkle Owner", "Sparkle Home Services");
  const fixit = await makeVendor("fixit@market.test", "Fixit Owner", "FixIt Appliance Co");
  const glow = await makeVendor("glow@market.test", "Glow Owner", "Glow Beauty Studio");

  // --- Services ---
  const services = [
    { vendor: sparkle.id, cat: "home-cleaning", title: "Deep Home Cleaning (2BR)", price: 4500, dur: 180, desc: "Full deep clean of a 2-bedroom flat." },
    { vendor: sparkle.id, cat: "home-cleaning", title: "Kitchen Sanitization", price: 1800, dur: 90, desc: "Degrease and sanitize kitchen surfaces." },
    { vendor: fixit.id, cat: "appliance-repair", title: "AC Servicing", price: 2500, dur: 60, desc: "Clean and service split AC unit." },
    { vendor: fixit.id, cat: "appliance-repair", title: "Refrigerator Repair", price: 3200, dur: 75, desc: "Diagnose and fix cooling issues." },
    { vendor: fixit.id, cat: "plumbing", title: "Leak Fix & Pipe Repair", price: 2000, dur: 60, desc: "Fix leaking taps and pipes." },
    { vendor: glow.id, cat: "beauty-wellness", title: "Home Facial (60 min)", price: 2800, dur: 60, desc: "Relaxing facial at your home." },
    { vendor: glow.id, cat: "beauty-wellness", title: "Bridal Makeup", price: 9000, dur: 120, desc: "Full bridal makeup package." },
  ];

  for (const s of services) {
    const exists = await prisma.service.findFirst({ where: { title: s.title, vendorId: s.vendor } });
    if (!exists) {
      await prisma.service.create({
        data: {
          vendorId: s.vendor,
          categoryId: categories[s.cat],
          title: s.title,
          description: s.desc,
          priceCents: s.price,
          durationMin: s.dur,
        },
      });
    }
  }

  // --- Sample end-user ---
  await prisma.user.upsert({
    where: { email: "user@market.test" },
    update: {},
    create: {
      email: "user@market.test",
      name: "Sample Customer",
      role: "USER",
      passwordHash: await hash("user123"),
    },
  });

  console.log("Seed complete.");
  console.log("Admin : admin@market.test / admin123");
  console.log("Vendor: sparkle@market.test / vendor123 (also fixit@, glow@)");
  console.log("User  : user@market.test / user123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
