'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, Clock, Users } from 'lucide-react';
import { Navbar } from '../../components/Navbar';
import { Footer } from '../../components/Footer';
import { Button } from '../../components/Button';
import { LoadingSpinner, EmptyState } from '../../components/Feedback';
import { fetchProducts } from '../../services/productService';

export default function ProductsPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchProducts()
      .then(setProducts)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-12">
        <div className="mb-10">
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">Products</h1>
          <p className="text-zinc-500 mt-2 max-w-2xl">
            Explore our product lineup and schedule a tailored walkthrough with one of our dedicated hosts.
          </p>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading products..." />
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">{error}</div>
        ) : products.length === 0 ? (
          <EmptyState title="No products available" description="Check back soon or contact an administrator." />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {products.map((product) => (
              <div
                key={product.id}
                className="bg-white rounded-xl border border-zinc-200 p-6 flex flex-col"
              >
                <div className="flex items-center justify-between text-xs text-zinc-500 mb-4">
                  <span className="inline-flex items-center gap-1 font-medium text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md border border-teal-100">
                    <Clock className="h-3 w-3" /> {product.default_duration_minutes} min
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3 w-3" /> {product.hosts?.length || 0} hosts
                  </span>
                </div>

                <h2 className="text-xl font-semibold text-zinc-900">{product.name}</h2>
                <p className="text-sm text-zinc-500 mt-1">{product.tagline}</p>
                <p className="text-sm text-zinc-600 mt-4 leading-relaxed">{product.description}</p>

                {Array.isArray(product.features) && product.features.length > 0 && (
                  <ul className="mt-5 space-y-2 flex-1">
                    {product.features.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-sm text-zinc-700">
                        <Check className="h-4 w-4 text-teal-700 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="mt-6 pt-4 border-t border-zinc-100 flex items-center gap-2">
                  <Link href={`/book?product=${product.slug}`} className="flex-1">
                    <Button className="w-full" size="sm">
                      Book Demo <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                  <Link href={`/products/${product.slug}`}>
                    <Button variant="secondary" size="sm">
                      Details
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
