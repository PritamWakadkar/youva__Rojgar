import '../config/env.js';
import { connectDB } from '../config/db.js';
import Category from '../models/Category.js';
import User from '../models/User.js';
import Setting from '../models/Setting.js';

const DEFAULT_CATEGORIES = [
  { name: 'Farmer / Agricultural Labour', slug: 'farmer-agricultural-labour', nameMr: 'शेतकरी / शेतमजूर', nameHi: 'किसान / कृषि मजदूर', icon: 'Sprout', defaultMinWage: 450, sortOrder: 1, description: 'Harvesting, sowing, irrigation, and farm operations' },
  { name: 'Mason (Mistri)', slug: 'mason-mistri', nameMr: 'गवंडी (मिस्त्री)', nameHi: 'राजमिस्त्री', icon: 'BrickWall', defaultMinWage: 800, sortOrder: 2, description: 'Brickwork, plastering, tiling, and concrete masonry' },
  { name: 'Painter', slug: 'painter', nameMr: 'पेंटर / रंगारी', nameHi: 'पेंटर', icon: 'Paintbrush', defaultMinWage: 700, sortOrder: 3, description: 'Interior, exterior, waterproofing, and texture painting' },
  { name: 'Plumber', slug: 'plumber', nameMr: 'प्लंबर / नळ कारागीर', nameHi: 'प्लंबर', icon: 'Wrench', defaultMinWage: 750, sortOrder: 4, description: 'Pipe fitting, drainage, bathroom fixtures, and leak repair' },
  { name: 'Electrician', slug: 'electrician', nameMr: 'इलेक्ट्रिशियन / वीज कारागीर', nameHi: 'इलेक्ट्रीशियन', icon: 'Zap', defaultMinWage: 800, sortOrder: 5, description: 'Wiring, switchboards, motor repairs, and solar setups' },
  { name: 'Carpenter', slug: 'carpenter', nameMr: 'सुतार', nameHi: 'बढ़ई', icon: 'Hammer', defaultMinWage: 800, sortOrder: 6, description: 'Doors, windows, furniture, and shuttering carpentry' },
  { name: 'Construction Labour', slug: 'construction-labour', nameMr: 'बांधकाम मजूर', nameHi: 'निर्माण मजदूर', icon: 'HardHat', defaultMinWage: 550, sortOrder: 7, description: 'Site preparation, mixing, curing, and civil support' },
  { name: 'Welder', slug: 'welder', nameMr: 'वेल्डर', nameHi: 'वेल्डर', icon: 'Flame', defaultMinWage: 850, sortOrder: 8, description: 'Arc/MIG welding, gates, grills, and structural steel' },
  { name: 'Cleaner', slug: 'cleaner', nameMr: 'सफाई कर्मचारी', nameHi: 'सफाई कर्मी', icon: 'Sparkles', defaultMinWage: 400, sortOrder: 9, description: 'Home, office, commercial, and post-construction cleaning' },
  { name: 'Driver', slug: 'driver', nameMr: 'वाहनचालक (ड्रायव्हर)', nameHi: 'ड्राइवर', icon: 'Truck', defaultMinWage: 700, sortOrder: 10, description: 'Tractor, tempo, truck, car, and commercial drivers' },
  { name: 'Housekeeping', slug: 'housekeeping', nameMr: 'हाऊसकीपिंग', nameHi: 'हाउसकीपिंग', icon: 'Home', defaultMinWage: 450, sortOrder: 11, description: 'Daily domestic help, facility upkeep, and caretaking' },
  { name: 'Loading and Unloading', slug: 'loading-and-unloading', nameMr: 'हमाली / लोडिंग-अनलोडिंग', nameHi: 'लोडिंग और अनलोडिंग', icon: 'Package', defaultMinWage: 500, sortOrder: 12, description: 'Warehouse, mandi, truck loading, and shifting labour' },
  { name: 'Helper', slug: 'helper', nameMr: 'मदतनीस (हेल्पर)', nameHi: 'हेल्पर', icon: 'Users', defaultMinWage: 450, sortOrder: 13, description: 'General workshop, site, shop, and event assistants' },
  { name: 'Other Skilled and Unskilled Workers', slug: 'other-workers', nameMr: 'इतर कुशल आणि अकुशल कामगार', nameHi: 'अन्य कुशल व अकुशल कामगार', icon: 'Briefcase', defaultMinWage: 500, sortOrder: 14, description: 'Tailoring, gardening, security, catering, and more' },
];

const runSeed = async () => {
  try {
    await connectDB();

    for (const cat of DEFAULT_CATEGORIES) {
      await Category.findOneAndUpdate(
        { slug: cat.slug },
        { $set: cat },
        { upsert: true, new: true }
      );
    }
    console.log(`[Seed] Upserted ${DEFAULT_CATEGORIES.length} worker categories.`);

    await Setting.findOneAndUpdate(
      { key: 'global' },
      {
        $setOnInsert: {
          key: 'global',
          platformName: 'Youva Rojgar',
          commissionPercent: Number(process.env.PLATFORM_COMMISSION_PERCENT) || 5,
        },
      },
      { upsert: true }
    );
    console.log('[Seed] Global platform settings initialized.');

    const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@youvarojgar.in';
    const adminMobile = process.env.SEED_ADMIN_MOBILE || '9999999999';
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe@12345';
    const adminName = process.env.SEED_ADMIN_NAME || 'System Administrator';

    const existingAdmin = await User.findOne({ email: adminEmail.toLowerCase() });
    if (!existingAdmin) {
      await User.create({
        name: adminName,
        email: adminEmail.toLowerCase(),
        mobile: adminMobile,
        password: adminPassword,
        role: 'ADMIN',
        isVerified: true,
        isEmailVerified: true,
        isMobileVerified: true,
        district: 'Pune',
        city: 'Pune',
      });
      console.log(`[Seed] Admin user created: ${adminEmail} (change password immediately after first login)`);
    } else {
      console.log(`[Seed] Admin user already exists: ${adminEmail}`);
    }

    process.exit(0);
  } catch (err) {
    console.error('[Seed] Failed:', err.message);
    process.exit(1);
  }
};

runSeed();
