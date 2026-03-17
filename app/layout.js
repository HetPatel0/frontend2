import "./globals.css";

export const metadata = {
  title: "Clinic CMS",
  description: "Clinic Queue Management System",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
