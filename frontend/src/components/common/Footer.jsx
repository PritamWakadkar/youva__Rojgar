import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from './Navbar';
import { Mail, Phone, MapPin } from 'lucide-react';

const Footer = () => (
  <footer
    className="border-t yr-border mt-16 no-print"
    style={{ backgroundColor: 'var(--bg-secondary)' }}
  >
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <div className="space-y-3">
          <BrandLogo />
          <p className="text-sm yr-text-secondary leading-relaxed max-w-xs">
            Connecting daily-wage workers, skilled tradespeople, farmers, contractors, and employers across urban and rural India.
          </p>
          <p className="text-xs font-semibold">काम शोधा, रोजगार मिळवा!</p>
        </div>

        <div>
          <h4 className="text-sm font-bold mb-3 uppercase tracking-wider">Platform</h4>
          <ul className="space-y-2 text-sm yr-text-secondary">
            <li><Link to="/jobs" className="hover:underline">Find Jobs</Link></li>
            <li><Link to="/workers" className="hover:underline">Find Workers</Link></li>
            <li><Link to="/register?role=WORKER" className="hover:underline">Register as Worker</Link></li>
            <li><Link to="/register?role=EMPLOYER" className="hover:underline">Hire a Worker</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold mb-3 uppercase tracking-wider">Company</h4>
          <ul className="space-y-2 text-sm yr-text-secondary">
            <li><Link to="/about" className="hover:underline">About Us</Link></li>
            <li><Link to="/contact" className="hover:underline">Contact Support</Link></li>
            <li><Link to="/login" className="hover:underline">Sign In</Link></li>
            <li><a href="/#faq" className="hover:underline">FAQ</a></li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-bold mb-3 uppercase tracking-wider">Contact</h4>
          <ul className="space-y-2.5 text-sm yr-text-secondary">
            <li className="flex items-center gap-2"><Mail className="w-4 h-4 shrink-0" /> support@youvarojgar.in</li>
            <li className="flex items-center gap-2"><Phone className="w-4 h-4 shrink-0" /> +91 98765 43210</li>
            <li className="flex items-center gap-2"><MapPin className="w-4 h-4 shrink-0" /> Pune, Maharashtra, India</li>
          </ul>
        </div>
      </div>

      <div className="border-t yr-border mt-10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs yr-text-muted">
        <p>© {new Date().getFullYear()} Youva Rojgar. All rights reserved.</p>
        <p>Built for India&apos;s Workforce • Marathi • हिंदी • English</p>
      </div>
    </div>
  </footer>
);

export default Footer;
