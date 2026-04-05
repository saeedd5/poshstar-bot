import { Telegraf, Markup, session } from 'telegraf';
import https from 'https';
import { prisma } from '../config/db.js';
import { stage } from './scenes.js'; 
import { cleanChat, safeDelete, sendMedia } from './utils.js';
import { renderCategories, renderTagList, renderProductsByTag, renderBreederList, renderProductsByBreeder } from './renders.js';

const agent = new https.Agent({ keepAlive: true, family: 4 });

export const setupBot = (token) => {
  const bot = new Telegraf(token, { telegram: { agent } });
  
  bot.use(session({ defaultSession: () => ({ msgIds: [], currentTargetMenu: null, cart: [] }) }));
  bot.use(stage.middleware());

  bot.use(async (ctx, next) => {
    if (ctx.from) {
      try {
        await prisma.user.upsert({
          where: { telegramId: BigInt(ctx.from.id) },
          update: { username: ctx.from.username, firstName: ctx.from.first_name, lastName: ctx.from.last_name },
          create: { telegramId: BigInt(ctx.from.id), username: ctx.from.username, firstName: ctx.from.first_name }
        });
      } catch (e) { console.error('User DB Error:', e.message); }
    }
    return next();
  });

  // ==========================================
  // دستور START
  // ==========================================
// ==========================================
  // دستور START و کیبورد اصلی
  // ==========================================
  bot.start(async (ctx) => {
    let config = await prisma.botConfig.findUnique({ where: { id: "1" } });
    if (!config) config = await prisma.botConfig.create({ data: { id: "1", startText: "Welcome!" } });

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

    // تگ‌هایی که تیک خورده‌اند در ردیف‌های بعدی (دو تا دو تا) اضافه می‌شوند
    for (let i = 0; i < mainTags.length; i += 2) {
      const row = [ `🏷 ${mainTags[i].title}` ];
      if (mainTags[i + 1]) row.push(`🏷 ${mainTags[i + 1].title}`);
      keyboardButtons.push(row);
    }

    const keyboard = Markup.keyboard(keyboardButtons).resize();
    await cleanChat(ctx);
    await sendMedia(ctx, config.startImage, { caption: config.startText, parse_mode: 'HTML', ...keyboard });
  });







  // ==========================================
  // هندلرهای کیبورد اصلی
  // ==========================================
  bot.hears('🌿 All Strain', async (ctx) => {
    await safeDelete(ctx); await cleanChat(ctx);
    
    const products = await prisma.product.findMany({ include: { breeder: true } });
    if (!products.length) return ctx.reply('No products available.');

    for (const prod of products) {
      if (!prod.pricingData) continue;
      const pricingArray = typeof prod.pricingData === 'string' ? JSON.parse(prod.pricingData) : prod.pricingData;
      if (!Array.isArray(pricingArray) || pricingArray.length === 0) continue;

      let breederText = prod.breeder ? `\n🌱 <i>${prod.breeder.title}</i>` : '';
      const caption = `🌿 <b>${prod.title}</b>${breederText}`;
      const buttons = [[Markup.button.callback(`🔍 Show Details`, `show_prod_${prod.id}`)]];
      
      const sentMsg = await sendMedia(ctx, prod.image, { caption, parse_mode: 'HTML', ...Markup.inlineKeyboard(buttons) });
      if (sentMsg) ctx.session.msgIds.push(sentMsg.message_id);
    }
        const closeMsg = await ctx.reply('🔻 Options:', Markup.inlineKeyboard([
      [Markup.button.callback('🔙 Close All', 'DELETE_MSG')]
    ]));
    ctx.session.msgIds.push(closeMsg.message_id);
  });


  bot.hears('🧊 Hash Performance', async (ctx) => { await safeDelete(ctx); await cleanChat(ctx); await renderCategories(ctx, 'HASH_PERFORMANCE'); });
  bot.hears('💎 Rosin Performance', async (ctx) => { await safeDelete(ctx); await cleanChat(ctx); await renderCategories(ctx, 'ROSIN_PERFORMANCE'); });
  bot.hears('👃 by Aroma', async (ctx) => { await safeDelete(ctx); await cleanChat(ctx); await renderTagList(ctx, 'AROMA', '👃 by Aroma'); });
  bot.hears('🌟 Collection', async (ctx) => { await safeDelete(ctx); await cleanChat(ctx); await renderTagList(ctx, 'COLLECTION', '🌟 Browse by Collection'); });
  bot.hears('🌱 by Breeder', async (ctx) => { await safeDelete(ctx); await cleanChat(ctx); await renderBreederList(ctx); });
  
  bot.hears(/^🏷 (.+)/, async (ctx) => {
    await safeDelete(ctx); await cleanChat(ctx);
    const tag = await prisma.tag.findUnique({ where: { title: ctx.match[1] } });
    if (tag) await renderProductsByTag(ctx, tag.id, tag.title);
  });

bot.hears('📩 Contact Support', async (ctx) => {
    await safeDelete(ctx); await cleanChat(ctx);
    
    // گرفتن تنظیمات از دیتابیس (برای متن پیام و عنوان دکمه)
    const config = await prisma.botConfig.findUnique({ where: { id: "1" } });
    
    const msg = await ctx.reply(config?.supportText || '📞 Contact our support team:', {
      parse_mode: 'HTML', 
      ...Markup.inlineKeyboard([
        [Markup.button.url(config?.supportBtnLabel || 'Chat with Admin', `https://t.me/PoshRosin`)]
      ])
    });
    
    ctx.session.msgIds.push(msg.message_id);
  });

  // bot.hears('🔎 Batch Verification', async (ctx) => {
  //   await safeDelete(ctx); await cleanChat(ctx);
  //   const msg = await ctx.reply('🚧 <b>Coming Soon!</b>', { parse_mode: 'HTML' });
  //   ctx.session.msgIds.push(msg.message_id);
  // });

  // ==========================================
  // کلیک روی دکمه‌های شیشه‌ای (Show Details, Tags, Cats)
  // ==========================================
  bot.action(/show_prod_(.+)/, async (ctx) => {
    const productId = ctx.match[1];
    try { await ctx.answerCbQuery(); } catch (e) {}
    await cleanChat(ctx);

    const prod = await prisma.product.findUnique({ where: { id: productId }, include: { breeder: true } });
    if (!prod) return ctx.reply('Product not found.');

    const allCategories = await prisma.category.findMany();
    let breederText = prod.breeder ? `\n🌱 <i>${prod.breeder.title}</i>` : '';
    const caption = `🌿 <b>${prod.title}</b>${breederText}\n\n📝 <b>Details:</b>\n${prod.description || 'No additional details.'}`;
    
    const buttons = [];
    if (prod.pricingData) {
      const pricingArray = typeof prod.pricingData === 'string' ? JSON.parse(prod.pricingData) : prod.pricingData;
      // if (Array.isArray(pricingArray)) {
      //   pricingArray.forEach(pData => {
      //     if (!pData.categoryId || !pData.price) return;
      //     const catName = allCategories.find(c => c.id === pData.categoryId)?.title || 'Category';
      //     buttons.push([Markup.button.callback(`🛒 ${catName} - $${pData.price}`, `buy_${prod.id}_${pData.price}`)]);
      //   });
      // }


      // ==========================================
      // کدی که باید در توابع فایل renders.js جایگزین شود
      // (درون حلقه‌ی for (const prod of matchedProducts))
      // ==========================================
      if (Array.isArray(pricingArray)) {
        pricingArray.forEach(pData => {
          if (!pData.categoryId || !pData.price) return;
          const catName = allCategories.find(c => c.id === pData.categoryId)?.title || 'Category';
          
          // ✅ خواندن وزن (اگر ادمین وارد کرده باشد)
          const weightText = pData.weight ? ` - ${pData.weight}g` : '';
          
          // ساخت متن دکمه: 🛒 Name - 1.5g - $50
          const btnLabel = `🛒 ${catName}${weightText} - $${pData.price}`;
          
          // ساخت callback_data (ارسال آیدی محصول، قیمت و وزن)
          // از آنجا که محدودیت ۶۴ کاراکتر داریم، باید حواسمان باشد.
          // فرمت جدید: buy_ID_PRICE_WEIGHT
          const weightParam = pData.weight ? pData.weight : '0'; // صفر یعنی وزنی ثبت نشده
          const callbackData = `buy_${prod.id}_${pData.price}_${weightParam}`;
          
          buttons.push([Markup.button.callback(btnLabel, callbackData)]);
        });
      }
    }

    const sentMsg = await sendMedia(ctx, prod.image, { caption, parse_mode: 'HTML', ...Markup.inlineKeyboard(buttons) });
    if (sentMsg) ctx.session.msgIds.push(sentMsg.message_id);
    
    const backMsg = await ctx.reply('🔻 Navigation:', Markup.inlineKeyboard([[Markup.button.callback('🔙 Back to All Strains', `back_to_all_strains`)]]));
    ctx.session.msgIds.push(backMsg.message_id);
  });

  bot.action('back_to_all_strains', async (ctx) => {
    try { await ctx.answerCbQuery(); } catch (e) {}
    bot.handleUpdate({ message: { text: '🌿 All Strain', chat: { id: ctx.chat.id } }, update_id: Date.now() });
  });

  bot.action(/breeder_id_(.+)/, async (ctx) => {
    await ctx.answerCbQuery(); await cleanChat(ctx);
    await renderProductsByBreeder(ctx, ctx.match[1]);
  });

  bot.action(/tag_id_(.+)/, async (ctx) => {
    await ctx.answerCbQuery(); await cleanChat(ctx);
    const tag = await prisma.tag.findUnique({ where: { id: ctx.match[1] } });
    if (tag) await renderProductsByTag(ctx, tag.id, tag.title);
  });

  bot.action(/cat_(.+)/, async (ctx) => {
    await ctx.answerCbQuery(); await cleanChat(ctx);
    await renderCategories(ctx, null, ctx.match[1]); 
  });

// ==========================================
  // بازگشت در دسته‌بندی‌ها (هوشمند برای ساختار درختی)
  // ==========================================
// ==========================================
  // بازگشت در دسته‌بندی‌ها (اصلاح شده برای خروج از حلقه)
  // ==========================================
  bot.action(/back_cat_(.+)/, async (ctx) => {
    const currentCatId = ctx.match[1];
    
    try { await ctx.answerCbQuery(); } catch (e) {}
    await cleanChat(ctx);

    // ۱. پیدا کردن دسته‌ای که الان داخل محصولاتش بودیم
    const currentCat = await prisma.category.findUnique({ 
      where: { id: currentCatId } 
    });

    if (!currentCat) {
      return ctx.reply('⚠️ Category not found.');
    }

    // ۲. تصمیم‌گیری برای مسیر بازگشت:
    if (currentCat.parentId) {
      // الف) اگر این دسته، "پدر" دارد (یعنی زیردسته است)
      // برگرد یک پله عقب و زیردسته‌های هم‌سطح را نشان بده
      await renderCategories(ctx, currentCat.type, currentCat.parentId);
    } else {
      // ب) اگر این دسته "پدر" ندارد (یعنی در ریشه Hash یا Rosin هستیم)
      // کلاً از محصولات خارج شو و لیست دسته‌بندی‌های اصلی آن نوع را نشان بده
      // نکته مهم: اینجا parentId را null می‌فرستیم!
      await renderCategories(ctx, currentCat.type, null);
    }
  });



  bot.action('back_menu', async (ctx) => {
    await ctx.answerCbQuery(); await cleanChat(ctx);
    const target = ctx.session.currentTargetMenu;
    if (target === 'AROMA') await renderTagList(ctx, 'AROMA', '👃 Browse by Aroma');
    else if (target === 'COLLECTION') await renderTagList(ctx, 'COLLECTION', '🌟 Collection');
    else if (target === 'BREEDER') await renderBreederList(ctx);
    else if (target) await renderCategories(ctx, target);
  });

// ✅ وقتی Close List کلیک شد، پیام‌ها را پاک کن و اگر کیبوردی رفت برگردان
// ==========================================
  // وقتی Close List کلیک شد، پیام را پاک کن و کیبورد اصلی را برگردان
  // ==========================================
  bot.action('DELETE_MSG', async (ctx) => {
    try { await ctx.answerCbQuery(); } catch (e) {}
    
    // ۱. پیام‌های شیشه‌ای قبلی را پاک کن
    await cleanChat(ctx);
    await safeDelete(ctx);
    
    // ۲. ساخت کیبورد اصلی
    const mainTags = await prisma.tag.findMany({ where: { showInMainMenu: true } });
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
    // ۳. ارسال پیام دائمی برای فیکس شدن کیبورد
    await ctx.reply('✅ List closed. Please select an option from the menu below:', 
      Markup.keyboard(keyboardButtons).resize()
    );
  });

  // ==========================================
  // سبد خرید و چک‌اوت
  // ==========================================
// ==========================================
  // هندلر کلیک روی دکمه سبد خرید 🛒
  // ==========================================
  // تغییر Regex برای دریافت 3 متغیر: (productId) _ (price) _ (weight)
  bot.action(/buy_(.+)_(.+)_(.+)/, async (ctx) => {
    const productId = ctx.match[1];
    const price = parseFloat(ctx.match[2]);
    const weight = parseFloat(ctx.match[3]); // ✅ دریافت وزن

    try { await ctx.answerCbQuery(); } catch (e) {}
    await cleanChat(ctx);

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) return ctx.reply('⚠️ Product error.');

    let catName = 'Item';
    const allCategories = await prisma.category.findMany();
    
    if (product.pricingData) {
      const pricingArray = typeof product.pricingData === 'string' ? JSON.parse(product.pricingData) : product.pricingData;
      if (Array.isArray(pricingArray)) {
        // پیدا کردن آیتم با تطبیق همزمان قیمت و وزن
        const matchedPrice = pricingArray.find(p => p.price === price && (p.weight == weight || (!p.weight && weight === 0)));
        if (matchedPrice && matchedPrice.categoryId) {
          catName = allCategories.find(c => c.id === matchedPrice.categoryId)?.title || 'Item';
        }
      }
    }

    // ارسال وزن به ویزارد (در صورت وجود)
    await ctx.scene.enter('ADD_TO_CART_WIZARD', {
      productId: product.id,
      productTitle: product.title,
      catName: catName,
      price: price,
      weight: weight > 0 ? weight : null // ✅
    });
  });






bot.hears('🛒 View Cart', async (ctx) => {
    await safeDelete(ctx); await cleanChat(ctx);

    const cart = ctx.session.cart || [];
    if (cart.length === 0) {
      const msg = await ctx.reply('🛒 Your cart is currently empty.');
      ctx.session.msgIds.push(msg.message_id);
      return;
    }

    let receipt = `🛒 <b>YOUR SHOPPING CART:</b>\n\n`;
    let grandTotal = 0;

    cart.forEach((item, index) => {
      const weightText = item.weight ? ` (${item.weight}g)` : '';
      receipt += `<b>${index + 1}. ${item.productTitle}</b> [${item.catName}]${weightText}\n`;
      receipt += `   ${item.quantity}x $${item.price} = <b>$${item.total}</b>\n\n`;
      grandTotal += item.total;
    });

    receipt += `💳 <b>Total Value: $${grandTotal.toFixed(2)}</b>\n`;

    const msg = await ctx.reply(receipt, {
      parse_mode: 'HTML',
      ...Markup.inlineKeyboard([
        [Markup.button.callback('💳 Proceed to Checkout', 'START_CHECKOUT')],
        [Markup.button.callback('🗑 Clear Cart', 'CLEAR_CART')]
      ])
    });
    ctx.session.msgIds.push(msg.message_id);
  });




  bot.action('CLEAR_CART', async (ctx) => {
    ctx.session.cart = [];
    await ctx.answerCbQuery('Cart cleared!');
    await safeDelete(ctx);
    ctx.reply('🛒 Your cart has been emptied.');
  });

  bot.action('START_CHECKOUT', async (ctx) => {
    await ctx.answerCbQuery();
    await cleanChat(ctx);
    ctx.scene.enter('CHECKOUT_WIZARD');
  });

  bot.action('GO_CHECKOUT', async (ctx) => {
    await ctx.answerCbQuery();
    await cleanChat(ctx);
    ctx.scene.enter('CHECKOUT_WIZARD');
  });

  
bot.action('KEEP_SHOPPING', async (ctx) => {
    try { await ctx.answerCbQuery(); } catch (e) {}
    await cleanChat(ctx);

    const mainTags = await prisma.tag.findMany({ where: { showInMainMenu: true } });
    
    // ✅ کیبورد اصلی جدید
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

    for (let i = 0; i < mainTags.length; i += 2) {
      const row = [ `🏷 ${mainTags[i].title}` ];
      if (mainTags[i + 1]) row.push(`🏷 ${mainTags[i + 1].title}`);
      keyboardButtons.push(row);
    }
    
    await ctx.reply('What would you like to view next?', Markup.keyboard(keyboardButtons).resize());

    // بازگشت به منوی قبلی کاربر
    const target = ctx.session.currentTargetMenu;
    if (target === 'AROMA') bot.handleUpdate({ message: { text: '👃 by Aroma', chat: { id: ctx.chat.id } }, update_id: Date.now() });
    else if (target === 'COLLECTION') bot.handleUpdate({ message: { text: '🌟 Collection', chat: { id: ctx.chat.id } }, update_id: Date.now() });
    else if (target === 'BREEDER') bot.handleUpdate({ message: { text: '🌱 by Breeder', chat: { id: ctx.chat.id } }, update_id: Date.now() });
    else bot.handleUpdate({ message: { text: '🌿 All Strain', chat: { id: ctx.chat.id } }, update_id: Date.now() });
  });






  // ==========================================
  // هندلر بازگشت به لیست اصلی (Hash یا Rosin)
  // ==========================================
  bot.action(/main_menu_(.+)/, async (ctx) => {
    const type = ctx.match[1]; // HASH_PERFORMANCE یا ROSIN_PERFORMANCE
    
    try { await ctx.answerCbQuery(); } catch (e) {}
    await cleanChat(ctx);
    await safeDelete(ctx);

    // لود کردن دسته‌های اصلی (آن‌هایی که parentId ندارند)
    await renderCategories(ctx, type, null);
  });






  return bot;
};