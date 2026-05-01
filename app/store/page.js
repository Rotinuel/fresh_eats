import Link from 'next/link';
import { ArrowRight, Clock, Shield, Star } from 'lucide-react';
import FeaturedProducts from '@/components/store/FeaturedProducts';

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="relative min-h-[85vh] flex items-center overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 bg-gradient-to-br from-dark-900 via-dark-800 to-dark-900" />
        <div className="absolute inset-0 opacity-30"
          style={{
            backgroundImage: 'radial-gradient(circle at 20% 50%, #fb8c0a22 0%, transparent 50%), radial-gradient(circle at 80% 20%, #e0680522 0%, transparent 50%)',
          }}
        />
        {/* Grid pattern */}
        <div className="absolute inset-0 opacity-5"
          style={{
            backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)',
            backgroundSize: '60px 60px',
          }}
        />

        <div className="relative max-w-6xl mx-auto px-4 py-20 grid md:grid-cols-2 gap-12 items-center">
          <div className="animate-fade-up">
            <div className="inline-flex items-center gap-2 bg-brand-500/10 border border-brand-500/20 rounded-full px-4 py-1.5 text-brand-400 text-sm font-medium mb-6">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-500" />
              </span>
              Now accepting orders
            </div>

            <h1 className="font-display text-5xl md:text-6xl lg:text-7xl font-bold leading-tight mb-6">
              Fresh Food,{' '}
              <span className="text-gradient">Fast Delivery</span>
            </h1>

            <p className="text-gray-400 text-lg leading-relaxed mb-8 max-w-md">
              Authentic Nigerian flavours crafted fresh daily. From jollof rice to pepper soup — delivered hot to your door in minutes.
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <Link
                href="/menu"
                className="btn-primary flex items-center justify-center gap-2 text-base"
              >
                Order Now <ArrowRight size={18} />
              </Link>
              <Link href="/order/track" className="btn-secondary flex items-center justify-center gap-2 text-base">
                Track My Order
              </Link>
            </div>

            {/* Trust badges */}
            <div className="flex items-center gap-6 mt-10">
              <div className="flex items-center gap-2 text-gray-500 text-sm">
                <Star size={14} className="text-brand-400 fill-brand-400" />
                <span>4.9 rating</span>
              </div>
              <div className="flex items-center gap-2 text-gray-500 text-sm">
                <Clock size={14} className="text-brand-400" />
                <span>30–45 min delivery</span>
              </div>
              <div className="flex items-center gap-2 text-gray-500 text-sm">
                <Shield size={14} className="text-brand-400" />
                <span>Secure payment</span>
              </div>
            </div>
          </div>

          {/* Hero Visual */}
          <div className="hidden md:flex items-center justify-center animate-fade-up animate-delay-200">
            <div className="relative w-80 h-80">
              <div className="absolute inset-0 bg-gradient-to-br from-brand-500/20 to-brand-700/10 rounded-full animate-float" />
              <div className="absolute inset-8 bg-gradient-to-br from-brand-500/30 to-brand-700/20 rounded-full animate-float animate-delay-300" />
              <div className="absolute inset-0 flex items-center justify-center text-9xl animate-float animate-delay-200">
                🍛
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: '🛵', title: 'Fast Delivery', desc: 'Get your order delivered in 30–45 minutes, hot and fresh.' },
              { icon: '👨‍🍳', title: 'Freshly Made', desc: 'Every meal is prepared fresh to order with quality ingredients.' },
              { icon: '💳', title: 'Secure Payments', desc: 'Pay safely with Paystack — cards, bank transfer, USSD.' },
            ].map((f, i) => (
              <div key={i} className="card p-6 hover:border-brand-500/30 transition-colors group">
                <div className="text-4xl mb-4 group-hover:scale-110 transition-transform inline-block">{f.icon}</div>
                <h3 className="text-white font-semibold text-lg mb-2">{f.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Products */}
      <section className="py-12 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div>
              <p className="text-brand-400 text-sm font-medium mb-1 uppercase tracking-widest">Popular picks</p>
              <h2 className="section-title">Today's Favourites</h2>
            </div>
            <Link href="/menu" className="btn-outline text-sm py-2 px-4 hidden sm:block">
              View All
            </Link>
          </div>
          <FeaturedProducts />
          <div className="text-center mt-8 sm:hidden">
            <Link href="/menu" className="btn-outline inline-flex">View Full Menu</Link>
          </div>
        </div>
      </section>

      {/* CTA Banner */}
      <section className="py-16 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-600 to-brand-800 p-10 md:p-16 text-center">
            <div className="absolute inset-0 opacity-10"
              style={{
                backgroundImage: 'radial-gradient(circle at 30% 50%, white 0%, transparent 50%)',
              }}
            />
            <h2 className="font-display text-3xl md:text-5xl font-bold text-white mb-4 relative">
              Hungry? Let's Fix That. 🍽️
            </h2>
            <p className="text-brand-100 text-lg mb-8 max-w-md mx-auto relative">
              Browse our full menu and get your favourite meal delivered in minutes.
            </p>
            <Link
              href="/menu"
              className="inline-flex items-center gap-2 bg-white text-brand-600 font-bold px-8 py-4 rounded-xl hover:bg-brand-50 transition-all active:scale-95 text-base relative"
            >
              Browse Menu <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
