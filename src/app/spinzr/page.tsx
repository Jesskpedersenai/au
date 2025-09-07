"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabaseClient';

interface Listing {
  id: string;
  title: string;
  artist: string;
  format: 'vinyl' | 'cd';
  genre: string | null;
  year: number | null;
  price: number;
  condition: string | null;
  description: string | null;
  created_at: string;
}

interface Media {
  id: string;
  listing_id: string;
  url: string;
}

export default function SpinzrHome() {
  const [listings, setListings] = useState<Listing[]>([]);
  const [covers, setCovers] = useState<Record<string, string | undefined>>({});

  useEffect(() => {
    let ignore = false;
    async function load() {
      const { data } = await supabase
        .from('listings')
        .select('*')
        .order('created_at', { ascending: false });
      if (data && !ignore) {
        setListings(data as Listing[]);
        const ids = data.map((l: any) => l.id);
        if (ids.length) {
          const { data: m } = await supabase
            .from('media')
            .select('listing_id,url')
            .in('listing_id', ids);
          const firstByListing: Record<string, string> = {};
          (m ?? []).forEach((x: any) => {
            if (!firstByListing[x.listing_id]) firstByListing[x.listing_id] = x.url;
          });
          setCovers(firstByListing);
        }
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, []);

  return (
    <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
      {listings.map((l) => (
        <Link key={l.id} href={`/spinzr/listing/${l.id}`} className="border rounded p-3 hover:shadow">
          <div className="aspect-square w-full bg-secondary mb-2 overflow-hidden rounded">
            {covers[l.id] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={covers[l.id]} alt={l.title} className="w-full h-full object-cover" />
            ) : null}
          </div>
          <div className="text-sm text-muted-foreground">{l.artist}</div>
          <div className="font-medium">{l.title}</div>
          <div className="text-xs mt-1">{l.format.toUpperCase()} • {l.genre ?? '—'} • {l.year ?? '—'}</div>
          <div className="text-sienna font-semibold mt-1">${l.price.toFixed(2)}</div>
        </Link>
      ))}
      {listings.length === 0 && (
        <div className="col-span-full text-center text-muted-foreground py-12">No listings yet</div>
      )}
    </div>
  );
}