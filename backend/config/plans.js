export const SUBSCRIPTION_PLANS = [
  {
    id: 'FREE',
    name: 'Free',
    tagline: 'Essential access to get started',
    price: 0,
    currency: 'INR',
    billingCycle: 'MONTHLY',
    durationDays: 0,
    commissionCapPercent: null, // uses platform default (5%)
    badge: '',
    popular: false,
    limits: {
      maxActiveJobs: 3,
      maxActiveApplications: 5,
    },
    features: [
      'Browse jobs and worker directory',
      'Up to 3 active job posts / 5 applications',
      'Standard 5% platform service fee',
      'Advance & full booking payment support',
      'Basic chat and attendance tracking',
    ],
  },
  {
    id: 'GO',
    name: 'Go',
    tagline: 'Best for regular workers & small contractors',
    price: 99,
    currency: 'INR',
    billingCycle: 'MONTHLY',
    durationDays: 30,
    commissionCapPercent: 3,
    badge: 'GO',
    popular: true,
    limits: {
      maxActiveJobs: 15,
      maxActiveApplications: 25,
    },
    features: [
      'Go Member badge on profile & listings',
      'Reduced 3% platform service fee',
      'Up to 15 active job posts / 25 applications',
      'Priority search visibility',
      'Instant SMS/in-app booking & advance alerts',
      'Downloadable payment & GST-ready receipts',
    ],
  },
  {
    id: 'PREMIUM',
    name: 'Premium',
    tagline: 'Zero commission & maximum hiring power',
    price: 199,
    currency: 'INR',
    billingCycle: 'MONTHLY',
    durationDays: 30,
    commissionCapPercent: 0,
    badge: 'PREMIUM',
    popular: false,
    limits: {
      maxActiveJobs: 9999,
      maxActiveApplications: 9999,
    },
    features: [
      '0% platform service fee on all bookings',
      'Premium Crown badge & top featured ranking',
      'Unlimited job posts & applications',
      'Priority worker payouts & dispute support',
      'Flexible 25% / 30% / 50% advance booking tools',
      'Full analytics & priority 24×7 support',
    ],
  },
];

export const getPlanById = (planId) => {
  const key = String(planId || '').toUpperCase();
  return SUBSCRIPTION_PLANS.find((p) => p.id === key) || null;
};

export const getEffectiveCommissionPercent = (defaultPercent, userSubscription) => {
  const isActive =
    userSubscription &&
    userSubscription.status === 'ACTIVE' &&
    (!userSubscription.expiresAt || new Date(userSubscription.expiresAt) > new Date());
  if (!isActive) return defaultPercent;

  const plan = getPlanById(userSubscription.plan);
  if (!plan || plan.commissionCapPercent === null) return defaultPercent;
  return Math.min(defaultPercent, plan.commissionCapPercent);
};
