import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import RoleBasedRedirect from '../RoleBasedRedirect';
import { cn } from "@/lib/utils";

const AppLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <Sidebar
        open={sidebarOpen}
        setOpen={setSidebarOpen}
      />

      {/* Main Content Area - Properly positioned next to sidebar */}
      <div className="flex-1 flex flex-col overflow-hidden lg:ml-0">
        {/* Mobile sidebar overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-40 bg-black bg-opacity-50 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Page Content - Optimized for different screen sizes */}
        <main className="flex-1 overflow-y-auto p-4 pt-16 lg:pt-6 lg:p-6 max-w-full">
          <div className="max-w-7xl mx-auto w-full">
            <RoleBasedRedirect>
              <Outlet />
            </RoleBasedRedirect>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AppLayout;
