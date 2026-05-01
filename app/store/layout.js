import StoreNavbar from '@/components/store/StoreNavbar';

export default function StoreLayout({ children }) {
  return (
    <div className="min-h-screen bg-dark-900">
      <StoreNavbar />
      <main>{children}</main>
      <footer className="border-t border-dark-700 mt-20 py-12 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <span className="text-2xl">🍽️</span>
                <span className="font-display text-xl font-bold text-white">FreshEats</span>
              </div>
              <p className="text-gray-500 text-sm leading-relaxed">
                Fresh, delicious food delivered straight to your door. We take pride in quality ingredients and timely delivery.
              </p>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Quick Links</h4>
              <ul className="space-y-2 text-gray-500 text-sm">
                <li><a href="/" className="hover:text-brand-400 transition-colors">Home</a></li>
                <li><a href="/menu" className="hover:text-brand-400 transition-colors">Menu</a></li>
                <li><a href="/cart" className="hover:text-brand-400 transition-colors">Cart</a></li>
                <li><a href="/order/track" className="hover:text-brand-400 transition-colors">Track Order</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4">Contact</h4>
              <ul className="space-y-2 text-gray-500 text-sm">
                <li>📧 orders@fresheats.com</li>
                <li>📱 {process.env.NEXT_PUBLIC_WHATSAPP || '+234 801 234 5678'}</li>
                <li>⏰ Mon–Sun: 8am – 10pm</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-dark-700 mt-10 pt-6 text-center text-gray-600 text-xs">
            © {new Date().getFullYear()} FreshEats. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
