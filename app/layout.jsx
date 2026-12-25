import "../public/styles.css";

export const metadata = {
  title: "Three years, Ropa",
  description: "A friendship anniversary for Ropa.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="gate-page">{children}</body>
    </html>
  );
}
