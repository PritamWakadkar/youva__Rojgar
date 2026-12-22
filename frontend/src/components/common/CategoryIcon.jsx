import React from 'react';
import {
  Sprout, BrickWall, Paintbrush, Wrench, Zap, Hammer, HardHat,
  Flame, Sparkles, Truck, Home, Package, Users, Briefcase,
} from 'lucide-react';

const ICON_MAP = {
  Sprout,
  BrickWall,
  Paintbrush,
  Wrench,
  Zap,
  Hammer,
  HardHat,
  Flame,
  Sparkles,
  Truck,
  Home,
  Package,
  Users,
  Briefcase,
};

export const CategoryIcon = ({ name, className = 'w-5 h-5' }) => {
  const Icon = ICON_MAP[name] || Briefcase;
  return <Icon className={className} />;
};
