// src/bot/renders.js
import { Markup } from 'telegraf';
import { prisma } from '../config/db.js';
import { sendMedia } from './utils.js';

// ==========================================
// 1. رندر دسته‌بندی‌ها (Hash & Rosin)
// ==========================================
export const renderCategories = async (ctx, type, parentId = null) => {
  if (type) ctx.session.currentTargetMenu = type;
  const whereClause = parentId ? { parentId } : { type: type, parentId: null };
  const categories = await prisma.category.findMany({ where: whereClause });

  if (!categories.length) {
    if (!parentId) {
      const msg = await ctx.reply(`No categories found.`);
      ctx.session.msgIds.push(msg.message_id);
      return;
    }
    return renderCategoryProducts(ctx, parentId);
  }

  let title = `📂 <b>Select an option:</b>`;
  if (parentId) {
    const parentCat = await prisma.category.findUnique({ where: { id: parentId } });
    if (parentCat) title = `📂 <b>${parentCat.title}</b>`;
  }

  const buttons = categories.map(cat => [Markup.button.callback(cat.title || 'Category', `cat_${cat.id}`)]);
  if (parentId) buttons.push([Markup.button.callback('🔙 Back', `back_cat_${parentId}`)]);

  const sentMsg = await ctx.reply(title, { parse_mode: 'HTML', ...Markup.inlineKeyboard(buttons) });
  ctx.session.msgIds.push(sentMsg.message_id);
};


// ==========================================
  // رندر محصولات یک دسته (اصلاح دکمه Back برای خروج از حلقه)
  // ==========================================
// const renderCategoryProducts = async (ctx, categoryId) => {
//     // ... کدهای ابتدایی تابع (پیدا کردن محصولات) دست نخورد ...
//     const category = await prisma.category.findUnique({ where: { id: categoryId } });
//     if (!category) return;

//     // ... بخش نمایش محصولات (حلقه for) دست نخورد ...
//     const allProducts = await prisma.product.findMany();
//     const matchedProducts = [];
//     for (const prod of allProducts) {
//       if (!prod.pricingData) continue;
//       const pricingArray = typeof prod.pricingData === 'string' ? JSON.parse(prod.pricingData) : prod.pricingData;
//       if (!Array.isArray(pricingArray)) continue;
//       const priceItem = pricingArray.find(p => p.categoryId === categoryId);
//       if (priceItem && priceItem.price) {
//         matchedProducts.push({ ...prod, currentPrice: priceItem.price });
//       }
//     }

//     // --- از اینجا به بعد اصلاح شود ---
//     if (!matchedProducts.length) {
//       // اگر محصولی نبود، دکمه بازگشت هوشمند
//       const backAction = category.parentId ? `cat_${category.parentId}` : `main_menu_${category.type}`;
//       const msg = await ctx.reply(`No products found in ${category.title}.`, Markup.inlineKeyboard([[Markup.button.callback('🔙 Back', backAction)]]));
//       ctx.session.msgIds.push(msg.message_id);
//       return;
//     }

//     for (const prod of matchedProducts) {
//       const caption = `🌿 <b>${prod.title}</b>\n${prod.description || ''}`;
//       const keyboard = Markup.inlineKeyboard([[Markup.button.callback(`🛒 ${category.title} - $${prod.currentPrice}`, `buy_${prod.id}_${prod.currentPrice}`)]]);
//       const sentMsg = await sendMedia(ctx, prod.image, { caption, parse_mode: 'HTML', ...keyboard });
//       if (sentMsg) ctx.session.msgIds.push(sentMsg.message_id);
//     }

//     // ✅ اصلاح دکمه بازگشت (خیلی مهم):
//     // اگر این دسته پدر دارد، برگرد به دسته پدر. اگر ندارد، برگرد به لیست اصلی (Hash یا Rosin)
//     const backAction = category.parentId ? `cat_${category.parentId}` : `main_menu_${category.type}`;

//     const backMsg = await ctx.reply('🔻 Navigation:', Markup.inlineKeyboard([
//       [Markup.button.callback('🔙 Back', backAction)]
//     ]));
//     ctx.session.msgIds.push(backMsg.message_id);
//   };

// ==========================================
  // رندر محصولات یک دسته (اصلاح شده برای نمایش تمام گزینه‌ها)
  // ==========================================
  const renderCategoryProducts = async (ctx, categoryId) => {
    const category = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!category) return;

    // 1. دریافت تمام محصولات
    const allProducts = await prisma.product.findMany();
    const matchedProducts = [];

    // 2. جستجوی محصولاتی که در این دسته قیمت‌گذاری شده‌اند
    for (const prod of allProducts) {
      if (!prod.pricingData) continue;
      const pricingArray = typeof prod.pricingData === 'string' ? JSON.parse(prod.pricingData) : prod.pricingData;
      if (!Array.isArray(pricingArray)) continue;

      // ✅ تغییر اصلی: به جای find از filter استفاده می‌کنیم
      // تا تمام گزینه‌های مربوط به این دسته را پیدا کنیم
      const priceItemsForCategory = pricingArray.filter(p => p.categoryId === categoryId);

      // اگر حداقل یک قیمت در این دسته برای این محصول وجود داشت
      if (priceItemsForCategory.length > 0) {
        matchedProducts.push({
          ...prod,
          // آرایه‌ای از تمام قیمت‌های این محصول در این دسته
          currentPrices: priceItemsForCategory 
        });
      }
    }

    // 3. اگر هیچ محصولی در این دسته نبود
    if (!matchedProducts.length) {
      const backAction = category.parentId ? `cat_${category.parentId}` : `main_menu_${category.type}`;
      const msg = await ctx.reply(`No products found in ${category.title}.`, Markup.inlineKeyboard([[Markup.button.callback('🔙 Back', backAction)]]));
      ctx.session.msgIds.push(msg.message_id);
      return;
    }

    // 4. نمایش محصولات
    for (const prod of matchedProducts) {
      const caption = `🌿 <b>${prod.title}</b>\n${prod.description || ''}`;
      const buttons = [];

      // ✅ ساخت دکمه برای هر قیمت پیدا شده
      prod.currentPrices.forEach(pData => {
        if (!pData.price) return;
        
        const weightText = pData.weight ? ` - ${pData.weight}g` : '';
        const btnLabel = `🛒 ${category.title}${weightText} - $${pData.price}`;
        const weightParam = pData.weight ? pData.weight : '0';
        const callbackData = `buy_${prod.id}_${pData.price}_${weightParam}`;
        
        buttons.push([Markup.button.callback(btnLabel, callbackData)]);
      });

      if (buttons.length > 0) {
        const sentMsg = await sendMedia(ctx, prod.image, { caption, parse_mode: 'HTML', ...Markup.inlineKeyboard(buttons) });
        if (sentMsg) ctx.session.msgIds.push(sentMsg.message_id);
      }
    }

    // 5. دکمه بازگشت
    const backAction = category.parentId ? `cat_${category.parentId}` : `main_menu_${category.type}`;
    const backMsg = await ctx.reply('🔻 Navigation:', Markup.inlineKeyboard([
      [Markup.button.callback('🔙 Back', backAction)]
    ]));
    ctx.session.msgIds.push(backMsg.message_id);
  };


  
// ==========================================
// 2. رندر تگ‌ها (Aroma & Collection)
// ==========================================
export const renderTagList = async (ctx, type, titleText) => {
  ctx.session.currentTargetMenu = type;
  const tags = await prisma.tag.findMany({ where: { type: type } });
  
  if (!tags.length) return ctx.reply(`No tags found for ${titleText}.`);

  const buttons = tags.map(t => [Markup.button.callback(t.title, `tag_id_${t.id}`)]);
  buttons.push([Markup.button.callback('🔙 Close List', 'DELETE_MSG')]);

  const msg = await ctx.reply(`<b>${titleText}:</b>\nSelect an option to view products:`, { parse_mode: 'HTML', ...Markup.inlineKeyboard(buttons) });
  ctx.session.msgIds.push(msg.message_id);
};

export const renderProductsByTag = async (ctx, tagId, tagName) => {
  const allProducts = await prisma.product.findMany();
  const matchedProducts = [];

  for (const prod of allProducts) {
    if (!prod.tagIds) continue;
    const tagsArray = typeof prod.tagIds === 'string' ? JSON.parse(prod.tagIds) : prod.tagIds;
    if (Array.isArray(tagsArray) && tagsArray.find(t => t.tagId === tagId)) {
      matchedProducts.push(prod);
    }
  }

  if (!matchedProducts.length) {
    const msg = await ctx.reply(`No products found for: ${tagName}`, Markup.inlineKeyboard([[Markup.button.callback('🔙 Back', `back_menu`)]]));
    ctx.session.msgIds.push(msg.message_id);
    return;
  }

  const allCategories = await prisma.category.findMany();

  for (const prod of matchedProducts) {
    const caption = `🌿 <b>${prod.title}</b>\n🏷 <i>${tagName}</i>\n${prod.description || ''}`;
    const pricingArray = typeof prod.pricingData === 'string' ? JSON.parse(prod.pricingData) : prod.pricingData;
    const buttons = [];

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




    if (buttons.length > 0) {
       const sentMsg = await sendMedia(ctx, prod.image, { caption, parse_mode: 'HTML', ...Markup.inlineKeyboard(buttons) });
       if (sentMsg) ctx.session.msgIds.push(sentMsg.message_id);
    }
  }

  const backMsg = await ctx.reply('🔻 Navigation:', Markup.inlineKeyboard([[Markup.button.callback('🔙 Back', `back_menu`)]]));
  ctx.session.msgIds.push(backMsg.message_id);
};

// ==========================================
// 3. رندر Breeder
// ==========================================
export const renderBreederList = async (ctx) => {
  ctx.session.currentTargetMenu = 'BREEDER';
  const breeders = await prisma.breeder.findMany();
  if (!breeders.length) return ctx.reply('No breeders found.');

  const buttons = breeders.map(b => [Markup.button.callback(b.title, `breeder_id_${b.id}`)]);
  buttons.push([Markup.button.callback('🔙 Close List', 'DELETE_MSG')]);

  const imgUrl = "http://187.77.219.229:3003/uploads/menu-BrowsebyBreeder.jpeg";
  const sentMsg = await sendMedia(ctx, imgUrl, { 
    caption: `<b>🌱 Browse by Breeder:</b>\nSelect a breeder to view their products:`, 
    parse_mode: 'HTML', 
    ...Markup.inlineKeyboard(buttons) 
  });

  if (sentMsg) ctx.session.msgIds.push(sentMsg.message_id);
};

export const renderProductsByBreeder = async (ctx, breederId) => {
  const breeder = await prisma.breeder.findUnique({ where: { id: breederId } });
  if (!breeder) return ctx.answerCbQuery('Breeder not found.');

  const matchedProducts = await prisma.product.findMany({ where: { breederId: breeder.id } });

  if (!matchedProducts.length) {
    const msg = await ctx.reply(`No products found for: ${breeder.title}`, Markup.inlineKeyboard([[Markup.button.callback('🔙 Back', `back_menu`)]]));
    ctx.session.msgIds.push(msg.message_id);
    return;
  }

  const allCategories = await prisma.category.findMany();

  for (const prod of matchedProducts) {
    const caption = `🌿 <b>${prod.title}</b>\n🌱 <i>${breeder.title}</i>\n${prod.description || ''}`;
    const pricingArray = typeof prod.pricingData === 'string' ? JSON.parse(prod.pricingData) : prod.pricingData;
    const buttons = [];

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

      

    if (buttons.length > 0) {
       const sentMsg = await sendMedia(ctx, prod.image, { caption, parse_mode: 'HTML', ...Markup.inlineKeyboard(buttons) });
       if (sentMsg) ctx.session.msgIds.push(sentMsg.message_id);
    }
  }

  const backMsg = await ctx.reply('🔻 Navigation:', Markup.inlineKeyboard([[Markup.button.callback('🔙 Back', `back_menu`)]]));
  ctx.session.msgIds.push(backMsg.message_id);
};