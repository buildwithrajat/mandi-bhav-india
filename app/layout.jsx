import "@fontsource-variable/dm-sans";
import "./globals.css";

export const metadata = {
  title: "Mandi Bhav India | Wholesale market prices",
  description:
    "Compare reported wholesale produce prices by mandi, variety and grade using AGMARKNET data.",
};
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
