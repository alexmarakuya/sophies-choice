import { NavLink, Outlet } from 'react-router-dom';
import { motion } from 'motion/react';

const tabs = [
  { to: '/', label: 'Lists', icon: '📋', activeIcon: '📋' },
  { to: '/pick', label: 'Pick!', icon: '🎰', activeIcon: '🎰' },
];

export function AppShell() {
  return (
    <div className="flex flex-col min-h-[100svh]">
      <div className="flex-1 overflow-y-auto pb-20">
        <Outlet />
      </div>
      <nav
        className="fixed bottom-0 inset-x-0 bg-surface/90 backdrop-blur-xl border-t-2 border-border z-50"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0)' }}
      >
        <div className="flex justify-around max-w-lg mx-auto">
          {tabs.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.to === '/'}
              className={({ isActive }) =>
                `flex flex-col items-center py-3 px-8 text-xs font-semibold transition-all ${
                  isActive ? 'text-primary-600' : 'text-text-tertiary'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <motion.span
                    className="text-2xl mb-0.5"
                    animate={isActive ? { scale: [1, 1.2, 1] } : {}}
                    transition={{ duration: 0.3 }}
                  >
                    {isActive ? tab.activeIcon : tab.icon}
                  </motion.span>
                  {tab.label}
                  {isActive && (
                    <motion.div
                      layoutId="nav-indicator"
                      className="absolute -top-0.5 w-8 h-1 rounded-full bg-gradient-to-r from-primary-400 to-purple-400"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
