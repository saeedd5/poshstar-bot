// src/bot/utils.js
import fs from 'fs';
import path from 'path';

export const cleanChat = async (ctx) => {
  const ids = ctx.session.msgIds || [];
  for (const id of ids) {
    try { await ctx.telegram.deleteMessage(ctx.chat.id, id); } catch (e) {}
  }
  ctx.session.msgIds = [];
};

export const safeDelete = async (ctx) => {
  try { await ctx.deleteMessage(); } catch (e) {}
};

export const sendMedia = async (ctx, url, params) => {
  try {
    if (!url) return await ctx.reply(params.caption || 'No description.', params);
    const filename = url.split('/').pop();
    const filePath = path.join(process.cwd(), 'public/uploads', filename);
    
    if (fs.existsSync(filePath)) {
      const source = { source: filePath };
      if (filename.toLowerCase().endsWith('.mp4')) return await ctx.replyWithVideo(source, params);
      else return await ctx.replyWithPhoto(source, params);
    } else {
      return await ctx.reply(params.caption || 'No description.', params);
    }
  } catch (e) {
    return await ctx.reply(params.caption || 'Info', { parse_mode: 'HTML', ...params.reply_markup });
  }
};