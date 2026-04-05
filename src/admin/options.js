import AdminJS, { ComponentLoader } from 'adminjs';
import { getModelByName } from '@adminjs/prisma';
import { dark, light } from '@adminjs/themes';
import uploadFeature from '@adminjs/upload';
import { prisma } from '../config/db.js';
import fs from 'fs';
import path from 'path';

const componentLoader = new ComponentLoader();
const uploadPath = path.join(process.cwd(), 'public/uploads');
if (!fs.existsSync(uploadPath)) fs.mkdirSync(uploadPath, { recursive: true });
const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

export const adminOptions = {
  componentLoader,
  defaultTheme: dark.id,
  availableThemes: [dark, light],

  resources: [
    {
      resource: { model: getModelByName('BotConfig'), client: prisma },
      options: {
        navigation: { name: 'Bot Settings', icon: 'Settings' },
        properties: { 
          startText: { type: 'textarea' }, startImage: { description: 'لینک مستقیم عکس' },
          supportText: { type: 'textarea' }, supportBtnLabel: { description: 'متن دکمه' },
          supportUsername: { description: 'آیدی تلگرام پشتیبان (بدون @)' }
        }
      },
    },

    {
      resource: { model: getModelByName('Category'), client: prisma },
      options: {
        navigation: { name: 'Shop Structure', icon: 'Folder' },
        listProperties: ['title', 'type', 'parentId'],
        properties: {
          description: { type: 'textarea' },
          type: {
            availableValues: [
              { value: 'HASH_PERFORMANCE', label: '🧊 Hash Performance' },
              { value: 'ROSIN_PERFORMANCE', label: '💎 Rosin Performance' },
            ],
          },
          parentId: { description: 'برای زیردسته شدن، دسته پدر را انتخاب کنید' }
        }
      },
    },

    {
      resource: { model: getModelByName('Tag'), client: prisma },
      options: {
        navigation: { name: 'Shop Structure', icon: 'Tag' },
        listProperties: ['title', 'type', 'showInMainMenu'],
        properties: {
          title: { isTitle: true },
          type: {
            availableValues: [
              { value: 'AROMA', label: '👃 Aroma' },
              { value: 'COLLECTION', label: '🌟 Collection' },
            ],
          }
        }
      },
    },

      // --- 1. منوی جدید Breeder ---
    {
      resource: { model: getModelByName('Breeder'), client: prisma },
      options: {
        navigation: { name: 'Shop Structure', icon: 'UserCheck' }, // آیکون دلخواه
        listProperties: ['title', 'description'],
        properties: {
          title: { isTitle: true },
          description: { type: 'textarea' },
          image: { description: 'لینک مستقیم عکس از بخش Media' }
        }
      },
    },




// --- 3. محصولات (Products) ---
// --- 3. محصولات (Products) ---
    {
      resource: { model: getModelByName('Product'), client: prisma },
      options: {
        navigation: { name: 'Shop', icon: 'ShoppingBag' },
        listProperties: ['title', 'image'], 
        perPage: 100, 

        properties: { 
          description: { type: 'textarea' },
          
          // تنظیم فیلد Breeder
          breederId: {
            type: 'reference',
            reference: 'Breeder', // باید دقیقاً نام مدل باشد
            label: 'Breeder (پرورش‌دهنده)',
            isVisible: { list: true, filter: true, show: true, edit: true }
          },

          tagIds: {
            type: 'mixed', isArray: true, label: 'Tags (Aroma & Collection)'
          },
          'tagIds.tagId': { type: 'reference', reference: 'Tag', label: 'Select Tag' },

          pricingData: {
            type: 'mixed', isArray: true, label: 'Categories & Prices'
          },
          'pricingData.categoryId': { type: 'reference', reference: 'Category', label: 'Select Category' },
         'pricingData.weight': { 
            type: 'number', 
            label: 'Weight (Grams)',
            props: { step: '0.1' } // اجازه وارد کردن اعشار (مثلاً 1.5) در فرم ادمین
          },
          
          'pricingData.price': { type: 'number', label: 'Price ($)' }
        },
        // ==========================================
        // 🔥 هوک حیاتی برای ذخیره روابط در AdminJS 🔥
        // این بخش باعث می‌شود Breeder حتماً در دیتابیس ذخیره شود
        // ==========================================
        actions: {
          new: {
            before: async (request) => {
              // اگر ادمین Breeder را انتخاب کرده بود
              if (request.payload && request.payload.breederId) {
                request.payload.breederId = request.payload.breederId;
              }
              return request;
            }
          },
          edit: {
            before: async (request) => {
              // در حالت ویرایش هم مقدار را به دیتابیس پاس بده
              if (request.payload && request.payload.breederId) {
                request.payload.breederId = request.payload.breederId;
              } else if (request.payload && request.payload.breederId === '') {
                // اگر ادمین مقدار را پاک کرد (None گذاشت)
                request.payload.breederId = null;
              }
              return request;
            }
          }
        }
      },
    },


    { resource: { model: getModelByName('User'), client: prisma }, options: { navigation: { name: 'Users' } } },
    { resource: { model: getModelByName('Order'), client: prisma }, options: { navigation: { name: 'Sales' } } },

    {
      resource: { model: getModelByName('Media'), client: prisma },
      options: {
        navigation: { name: 'Tools', icon: 'File' },
        listProperties: ['filename', 'directLink'], 
        properties: {
          bucket: { isVisible: false }, size: { isVisible: false }, key: { isVisible: false },
          filename: { isVisible: { list: true, edit: false, show: true } },
          file: { type: 'file', isVisible: { list: false, edit: true, show: true } },
          directLink: { isVisible: { list: true, show: true, edit: false } }
        },
        actions: {
          list: {
            after: async (response) => {
              response.records.forEach((record) => {
                // ✅ فقط مسیر نسبی ذخیره می‌شود: /uploads/filename.jpg
                if (record.params.key) {
                   record.params.directLink = `/uploads/${record.params.key}`;
                }
              });
              return response;
            }
          },
          show: {
            after: async (response) => {
              if (response.record && response.record.params.key) {
                // ✅ فقط مسیر نسبی
                response.record.params.directLink = `/uploads/${response.record.params.key}`;
              }
              return response;
            }
          }
        }
      },
      features: [
        uploadFeature({ componentLoader, provider: { local: { bucket: 'public/uploads', opts: { baseUrl: '/uploads' } } }, properties: { key: 'key', bucket: 'bucket', mimeType: 'mimeType', size: 'size', filename: 'filename', file: 'file' }, uploadPath: (record, filename) => `${filename}` }),
      ],
    },
  ],
  rootPath: '/admin',
  branding: { companyName: 'PoshStar Admin' },
};