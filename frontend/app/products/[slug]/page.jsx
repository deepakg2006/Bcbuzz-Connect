'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, Clock, Globe } from 'lucide-react';
import { Navbar } from '../../../components/Navbar';
import { Footer } from '../../../components/Footer';
import { Button } from '../../../components/Button';
import { LoadingSpinner } from '../../../components/Feedback';
import { fetchProduct } from '../../../services/productService';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) return;
    fetchProduct(slug)
      .then(setProduct)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [slug]);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-10">
        <Link href="/products" className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900 mb-6">
          <ArrowLeft className="h-4 w-4" /> Back to products
        </Link>

        {loading ? (
          <LoadingSpinner label="Loading product details..." />
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</div>
        ) : !product ? null : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-xl border border-zinc-200 p-8">
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 bg-teal-50 border border-teal-100 px-2.5 py-1 rounded-md mb-4">
                  <Clock className="h-3.5 w-3.5" />
                  {product.default_duration_minutes} minute demo · {product.buffer_minutes} min buffer
                </div>
                <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">{product.name}</h1>
                <p className="text-lg text-zinc-500 mt-2">{product.tagline}</p>
                <p className="text-zinc-700 mt-6 leading-relaxed">{product.description}</p>

                {Array.isArray(product.features) && product.features.length > 0 && (
                  <div className="mt-8 pt-6 border-t border-zinc-100">
                    <h2 className="text-sm font-semibold text-zinc-900 uppercase tracking-wider mb-4">
                      Key capabilities
                    </h2>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {product.features.map((f) => (
                        <li key={f} className="flex items-start gap-2.5 text-sm text-zinc-700">
                          <Check className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <div className="bg-white rounded-xl border border-zinc-200 p-6">
                <h3 className="text-base font-semibold text-zinc-900">Ready for a live walkthrough?</h3>
                <p className="text-sm text-zinc-500 mt-1">
                  Pick a specialist host and choose an available date and time.
                </p>
                <Link href={`/book?product=${product.slug}`} className="block mt-5">
                  <Button className="w-full" size="lg">
                    Book a Demo <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </div>

              <div className="bg-white rounded-xl border border-zinc-200 p-6">
                <h3 className="text-sm font-semibold text-zinc-900 mb-4">Assigned specialists</h3>
                {product.hosts?.length ? (
                  <div className="space-y-4">
                    {product.hosts.map((host) => (
                      <div key={host.id} className="pb-4 border-b border-zinc-100 last:border-0 last:pb-0">
                        <p className="text-sm font-medium text-zinc-900">{host.full_name}</p>
                        <p className="text-xs text-zinc-500">{host.job_title || 'Product Specialist'}</p>
                        <p className="text-xs text-zinc-400 mt-1 inline-flex items-center gap-1">
                          <Globe className="h-3 w-3" /> {host.timezone}
                        </p>
                        <Link
                          href={`/book?product=${product.slug}&host=${host.id}`}
                          className="block mt-2 text-xs font-medium text-teal-700 hover:text-teal-800"
                        >
                          Book with {host.full_name.split(' ')[0]} →
                        </Link>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-zinc-500">No specialists currently assigned.</p>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
