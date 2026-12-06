import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import { COOKIE_NAME, verifySessionToken } from "@/app/lib/session";
import ToastProvider from "@/app/components/ToastProvider";
import UserActivityHeartbeat from "@/app/components/UserActivityHeartbeat";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "FinPilot",
  description: "Personal finance planning for India",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const session = await verifySessionToken(cookieStore.get(COOKIE_NAME)?.value);

  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-slate-50 text-slate-950">
        <ToastProvider>
          {session ? (
            <div className="min-h-screen">
              <UserActivityHeartbeat />
              <Navbar />
              <div className="flex">
                <Sidebar />
                <main className="min-w-0 flex-1 p-4 md:p-8">{children}</main>
              </div>
            </div>
          ) : (
            children
          )}
        </ToastProvider>
      </body>
    </html>
  );
}
