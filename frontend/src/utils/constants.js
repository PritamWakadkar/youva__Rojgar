export const WORKER_CATEGORIES = [
  { name: 'Farmer / Agricultural Labour', slug: 'farmer-agricultural-labour', icon: 'Sprout', mr: 'शेतकरी / शेतमजूर', hi: 'किसान / कृषि मजदूर', minWage: 450 },
  { name: 'Mason (Mistri)', slug: 'mason-mistri', icon: 'BrickWall', mr: 'गवंडी (मिस्त्री)', hi: 'राजमिस्त्री', minWage: 800 },
  { name: 'Painter', slug: 'painter', icon: 'Paintbrush', mr: 'पेंटर / रंगारी', hi: 'पेंटर', minWage: 700 },
  { name: 'Plumber', slug: 'plumber', icon: 'Wrench', mr: 'प्लंबर / नळ कारागीर', hi: 'प्लंबर', minWage: 750 },
  { name: 'Electrician', slug: 'electrician', icon: 'Zap', mr: 'इलेक्ट्रिशियन / वीज कारागीर', hi: 'इलेक्ट्रीशियन', minWage: 800 },
  { name: 'Carpenter', slug: 'carpenter', icon: 'Hammer', mr: 'सुतार', hi: 'बढ़ई', minWage: 800 },
  { name: 'Construction Labour', slug: 'construction-labour', icon: 'HardHat', mr: 'बांधकाम मजूर', hi: 'निर्माण मजदूर', minWage: 550 },
  { name: 'Welder', slug: 'welder', icon: 'Flame', mr: 'वेल्डर', hi: 'वेल्डर', minWage: 850 },
  { name: 'Cleaner', slug: 'cleaner', icon: 'Sparkles', mr: 'सफाई कर्मचारी', hi: 'सफाई कर्मी', minWage: 400 },
  { name: 'Driver', slug: 'driver', icon: 'Truck', mr: 'वाहनचालक (ड्रायव्हर)', hi: 'ड्राइवर', minWage: 700 },
  { name: 'Housekeeping', slug: 'housekeeping', icon: 'Home', mr: 'हाऊसकीपिंग', hi: 'हाउसकीपिंग', minWage: 450 },
  { name: 'Loading and Unloading', slug: 'loading-and-unloading', icon: 'Package', mr: 'हमाली / लोडिंग-अनलोडिंग', hi: 'लोडिंग और अनलोडिंग', minWage: 500 },
  { name: 'Helper', slug: 'helper', icon: 'Users', mr: 'मदतनीस (हेल्पर)', hi: 'हेल्पर', minWage: 450 },
  { name: 'Other Skilled and Unskilled Workers', slug: 'other-workers', icon: 'Briefcase', mr: 'इतर कुशल आणि अकुशल कामगार', hi: 'अन्य कुशल व अकुशल कामगार', minWage: 500 },
];

export const INDIAN_DISTRICTS = [
  'Pune', 'Mumbai', 'Nagpur', 'Nashik', 'Thane', 'Chhatrapati Sambhajinagar',
  'Solapur', 'Kolhapur', 'Satara', 'Sangli', 'Ahmednagar', 'Jalgaon',
  'Amravati', 'Latur', 'Nanded', 'Akola', 'Wardha', 'Beed',
  'Delhi', 'Bengaluru', 'Hyderabad', 'Ahmedabad', 'Surat', 'Jaipur', 'Indore', 'Lucknow',
];

export const formatCurrency = (value) => {
  const num = Number(value) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
};

export const formatDate = (date) => {
  if (!date) return '—';
  return new Date(date).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const getCategoryLabel = (catName, lang = 'en') => {
  const found = WORKER_CATEGORIES.find((c) => c.name.toLowerCase() === String(catName).toLowerCase());
  if (!found) return catName;
  if (lang === 'mr') return found.mr;
  if (lang === 'hi') return found.hi;
  return found.name;
};

export const getStatusStyle = (status) => {
  const s = String(status || '').toUpperCase();
  if (['VERIFIED', 'OPEN', 'COMPLETED', 'PAID', 'SUCCESS', 'CAPTURED', 'APPROVED', 'CONFIRMED', 'HIRED', 'AVAILABLE', 'PRESENT', 'EMPLOYER_APPROVED', 'ACTIVE', 'PREMIUM'].includes(s)) {
    return { color: 'var(--status-success)', backgroundColor: 'var(--status-success-bg)', borderColor: 'transparent' };
  }
  if (['PENDING', 'PENDING_APPROVAL', 'SHORTLISTED', 'PROCESSING', 'IN_PROGRESS', 'ACCEPTED', 'HALF_DAY', 'WORKER_CONFIRMED', 'BUSY', 'CREATED', 'PARTIAL', 'GO'].includes(s)) {
    return { color: 'var(--status-warning)', backgroundColor: 'var(--status-warning-bg)', borderColor: 'transparent' };
  }
  if (['REJECTED', 'FAILED', 'CANCELLED', 'BLOCKED', 'REFUNDED', 'ABSENT', 'DISPUTED', 'UNAVAILABLE', 'EXPIRED'].includes(s)) {
    return { color: 'var(--status-danger)', backgroundColor: 'var(--status-danger-bg)', borderColor: 'transparent' };
  }
  return { color: 'var(--status-info)', backgroundColor: 'var(--status-info-bg)', borderColor: 'transparent' };
};

export const formatPaymentPurpose = (purpose, advancePercent) => {
  switch (purpose) {
    case 'BOOKING_ADVANCE':
      return advancePercent ? `Advance (${advancePercent}%)` : 'Advance Payment';
    case 'BOOKING_BALANCE':
      return 'Balance Payment';
    case 'SUBSCRIPTION':
      return 'Subscription';
    case 'BOOKING_FULL':
    default:
      return 'Full Payment';
  }
};
