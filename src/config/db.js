// import { PrismaClient } from '@prisma/client';

// // ایجاد یک نمونه از کلاینت دیتابیس
// export const prisma = new PrismaClient();




import { PrismaClient } from '@prisma/client';

// --- اضافه کردن این بخش برای حل مشکل BigInt ---
BigInt.prototype.toJSON = function () {
  return this.toString();
};
// ---------------------------------------------

export const prisma = new PrismaClient();