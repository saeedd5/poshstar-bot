import { Scenes, Markup } from 'telegraf';
import { prisma } from '../config/db.js';
import { createInvoice } from '../services/payment.js';




// ==========================================
// 💡 تابع کمکی برای برگرداندن کیبورد اصلی در ویزاردها
// ==========================================
const getMainMenuKeyboard = async () => {
  const mainTags = await prisma.tag.findMany({ where: { showInMainMenu: true } });
  
  // ✅ چیدمان دقیق و جدید کیبورد (بدون Batch Verification)
const keyboardButtons = [
  ['🌿 All Strain', '🛒 View Cart'],                    // ردیف ۱
  ['👃 by Aroma', '🌱 by Breeder'],                     // ردیف ۲
  ['🧊 Hash Performance', '💎 Rosin Performance'],      // ردیف ۳
  [
    Markup.button.webApp('🌐 Open Web App', process.env.FRONTEND_URL),
    '📩 Contact Support',
    '🌟 Collection'
  ]                                                     // ردیف آخر → سه دکمه در یک ردیف
];

  // تگ‌هایی که تیک خورده‌اند در ردیف‌های بعدی اضافه می‌شوند
  for (let i = 0; i < mainTags.length; i += 2) {
    const row = [ `🏷 ${mainTags[i].title}` ];
    if (mainTags[i + 1]) row.push(`🏷 ${mainTags[i + 1].title}`);
    keyboardButtons.push(row);
  }

  return Markup.keyboard(keyboardButtons).resize();
};



// ==========================================
// 1. ویزارد افزودن به سبد خرید
// ==========================================
const addToCartWizard = new Scenes.WizardScene(
  'ADD_TO_CART_WIZARD',

  // --- گام ۱: پرسیدن تعداد (اصلاح شده) ---
  async (ctx) => {
    // ۱. استخراج متغیرها از سشن
    const { productTitle, catName, price, weight } = ctx.scene.session.state;

    // ۲. ساخت متن برای نمایش وزن
    // اگر وزن وجود داشت (مثلاً 1.5g)
    const weightText = weight && weight > 0 ? ` (${weight}g)` : ''; 
    // متن برای داخل پرانتز سوال
    const unitDescription = weight && weight > 0 ? `${weight}g` : 'item';

    // ۳. ارسال پیام با استفاده از متغیرهای ساخته شده
    await ctx.reply(
      `🛒 <b>Adding to Cart</b>\n\n` +
      `🌿 <b>Strain:</b> ${productTitle}${weightText}\n` + // ✅ وزن کنار عنوان نمایش داده می‌شود
      `🏷 <b>Type:</b> ${catName}\n` +
      `💰 <b>Price:</b> $${price}\n\n` +
      `🔢 <b>How many do you want to add?</b> ( ${unitDescription} / 1 Jar • Enter 1 to 100):`, // ✅ وزن در سوال نمایش داده می‌شود
      {
        parse_mode: 'HTML',
        ...Markup.keyboard([['❌ Cancel']]).resize().oneTime()
      }
    );
    return ctx.wizard.next();
  },
  // گام ۲: ذخیره در سبد و پرسش برای ادامه
  async (ctx) => {
    const text = ctx.message?.text;
    if (text === '❌ Cancel' || text === '/cancel') {
      const keyboard = await getMainMenuKeyboard();
      // ✅ اصلاح شد: کیبورد ارسال می‌شود
      await ctx.reply('❌ Cancelled.', keyboard); 
      return ctx.scene.leave();
    }

    const quantity = parseInt(text);
    if (isNaN(quantity) || quantity < 1 || quantity > 100) {
      await ctx.reply('⚠️ Invalid quantity. Enter a number between 1 and 100.');
      return; 
    }

    // اضافه کردن به سبد خرید در Session کاربر
    const { productId, productTitle, catName, price, weight } = ctx.scene.session.state; // weight اضافه شد
    
    if (!ctx.session.cart) ctx.session.cart = []; // اطمینان از وجود سبد
    
    ctx.session.cart.push({
      productId,
      productTitle,
      catName,
      price,
      quantity,
      weight,
      total: price * quantity
    });
    const keyboard = await getMainMenuKeyboard();

    // پاک کردن کیبورد متنی
    await ctx.reply('✅ Item added to cart!', keyboard);

    // پرسش: ادامه خرید یا تسویه؟
    await ctx.reply(
      `🛍 <b>Cart Updated!</b>\n\n` +
      `You added <b>${quantity}x ${productTitle} [${catName}]</b> to your cart.\n\n` +
      `What would you like to do next?`,
      {
        parse_mode: 'HTML',
        ...Markup.inlineKeyboard([
          [Markup.button.callback('🛒 Checkout Now', 'GO_CHECKOUT')],
          [Markup.button.callback('🔍 Keep Shopping', 'KEEP_SHOPPING')]
        ])
      }
    );
    
    return ctx.scene.leave();
  }
);

// ==========================================
// 2. ویزارد تسویه حساب نهایی (Checkout)
// ==========================================
const checkoutWizard = new Scenes.WizardScene(
  'CHECKOUT_WIZARD',

  // گام ۱: نمایش فاکتور موقت و تایید
  async (ctx) => {
    const cart = ctx.session.cart || [];
    if (cart.length === 0) {
      await ctx.reply('⚠️ Your cart is empty.');
      return ctx.scene.leave();
    }

    let receipt = `🧾 <b>YOUR CART:</b>\n\n`;
    let grandTotal = 0;

    cart.forEach((item, index) => {
      const weightText = item.weight ? ` (${item.weight}g)` : ''; // باید داخل حلقه باشد
      receipt += `${index + 1}. <b>${item.productTitle}</b> [${item.catName}]${weightText}\n`;
      receipt += `   ${item.quantity}x $${item.price} = $${item.total}\n\n`;
      grandTotal += item.total;
    });

    receipt += `💳 <b>GRAND TOTAL: $${grandTotal.toFixed(2)}</b>\n\n`;
    receipt += `Do you want to proceed to checkout?`;

    await ctx.reply(receipt, {
      parse_mode: 'HTML',
      ...Markup.keyboard([['✅ Proceed to Checkout', '❌ Cancel Checkout']]).resize().oneTime()
    });
    
    return ctx.wizard.next();
  },

  // گام ۲: دریافت آدرس
  async (ctx) => {
    const text = ctx.message?.text;
    if (text === '❌ Cancel Checkout' || text === '/cancel') {
      const keyboard = await getMainMenuKeyboard();
      // ✅ اصلاح شد:
      await ctx.reply('❌ Checkout Cancelled. Your items are still in the cart.', keyboard);
      return ctx.scene.leave();
    }

    if (text !== '✅ Proceed to Checkout') return; 

    await ctx.reply(
      `📍 <b>Delivery Address</b>\n\nPlease type your full delivery address:`,
      { parse_mode: 'HTML', ...Markup.keyboard([['❌ Cancel Checkout']]).resize().oneTime() }
    );
    return ctx.wizard.next();
  },

  // گام ۳: دریافت تلفن
 async (ctx) => {
    const text = ctx.message?.text;
    if (text === '❌ Cancel Checkout' || text === '/cancel') {
      const keyboard = await getMainMenuKeyboard();
      // ✅ اصلاح شد:
      await ctx.reply('❌ Checkout Cancelled.', keyboard);
      return ctx.scene.leave();
    }

    if (!text || text.length < 5) {
      await ctx.reply('⚠️ Please provide a valid address.');
      return;
    }

    ctx.scene.session.state.address = text;

    await ctx.reply(
      `📞 <b>Phone Number</b>\n\nPlease type your contact phone number:`,
      { parse_mode: 'HTML', ...Markup.keyboard([['❌ Cancel Checkout']]).resize().oneTime() }
    );
    return ctx.wizard.next();
  },

  // گام ۴: صدور فاکتور NOWPayments
  async (ctx) => {
    const text = ctx.message?.text;
    const keyboard = await getMainMenuKeyboard();

    if (text === '❌ Cancel Checkout' || text === '/cancel') {
      // ✅ اصلاح شد:
      await ctx.reply('❌ Checkout Cancelled.', keyboard);
      return ctx.scene.leave();
    }

    if (!text || text.length < 5) {
      await ctx.reply('⚠️ Please provide a valid phone number.');
      return;
    }

    const phone = text;
    const address = ctx.scene.session.state.address;
    const cart = ctx.session.cart;

    // ✅ اصلاح شد: هنگام ساخت فاکتور هم کیبورد را برگردان
    await ctx.reply('🔄 <i>Generating your secure invoice, please wait...</i>', { parse_mode: 'HTML', ...keyboard });


    // محاسبه قیمت کل و ساخت متن توضیحات برای درگاه
// محاسبه قیمت کل و ساخت متن توضیحات برای درگاه
    let grandTotal = 0;
    let orderDetails = "Order Items:\n";
    cart.forEach(item => {
      const weightText = item.weight ? ` (${item.weight}g)` : ''; // باید داخل حلقه باشد
      grandTotal += item.total;
      orderDetails += `- ${item.quantity}x ${item.productTitle} [${item.catName}]${weightText}\n`;
    });

    const invoice = await createInvoice(grandTotal, `Order from Telegram Bot (${cart.length} items)`);

    if (!invoice || !invoice.invoice_url) {
      await ctx.reply('⚠️ Payment Gateway Error. Please try again later.');
      return ctx.scene.leave();
    }

    // ثبت در دیتابیس
    const user = await prisma.user.findUnique({ where: { telegramId: BigInt(ctx.from.id) } });
    
    await prisma.order.create({
      data: {
        user: { connect: { id: user.id } },
        amount: grandTotal,
        cartItems: JSON.stringify(cart), // ✅ ذخیره کل سبد خرید در دیتابیس
        details: orderDetails,
        address: address,
        phone: phone,
        paymentId: String(invoice.id),
        paymentUrl: invoice.invoice_url,
        paymentStatus: 'pending' 
      }
    });

    // خالی کردن سبد خرید بعد از ثبت موفق فاکتور
    ctx.session.cart = [];

    await ctx.reply(
      `🧾 <b>INVOICE READY</b>\n\n` +
      `${orderDetails}\n` +
      `📍 <b>Address:</b> ${address}\n` +
      `📞 <b>Phone:</b> ${phone}\n\n` +
      `💳 <b>TOTAL TO PAY:</b> $${grandTotal.toFixed(2)}\n\n` +
      `Click below to pay via Crypto (NOWPayments).`,
      {
        parse_mode: 'HTML',
        ...Markup.inlineKeyboard([
          [Markup.button.url('👉 PAY NOW (Crypto)', invoice.invoice_url)],
          [Markup.button.callback('❌ Close Invoice', 'DELETE_MSG')]
        ])
      }
    );

    return ctx.scene.leave();
  }
);

export const stage = new Scenes.Stage([addToCartWizard, checkoutWizard]);