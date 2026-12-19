'use client';

import { Link } from '@/i18n/navigation';
import React, { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';

import { Bookmark, ExternalLink, ArrowLeft, Trash2 } from 'lucide-react';
import { CURATED_LEARNING_RESOURCES } from '@/lib/data/learning-data';
import { LearningBookmarksStore } from '@/lib/data/activity-stores';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

export default function BookmarksPage() {
  const tLearn = useTranslations('Learning');
  const tCommon = useTranslations('Common');
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);

  useEffect(() => {
    setBookmarkedIds(LearningBookmarksStore.getAll());
  }, []);

  const bookmarked = CURATED_LEARNING_RESOURCES.filter((r) => bookmarkedIds.includes(r.id));

  const handleRemove = (id: string) => {
    setBookmarkedIds(LearningBookmarksStore.toggle(id));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-brand-ink/20">
        <Link href={ROUTES.app.learning.home} className="text-xs font-bold uppercase text-brand-ink flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> {tLearn('backToHub')}
        </Link>
        <Badge variant="yellow">{tLearn('savedCount', { count: bookmarked.length })}</Badge>
      </div>

      <div>
        <h1 className="font-display text-4xl uppercase text-brand-ink">{tLearn('bookmarksHeading')}</h1>
        <p className="text-sm text-brand-ink/80 mt-1">
          {tLearn('bookmarksSub')}
        </p>
      </div>

      {bookmarked.length === 0 ? (
        <Card className="p-10 text-center space-y-4">
          <Bookmark className="w-10 h-10 text-brand-orange mx-auto" />
          <h2 className="font-display text-2xl uppercase text-brand-ink">{tLearn('noBookmarksTitle')}</h2>
          <p className="text-xs text-brand-ink/75 max-w-md mx-auto">
            {tLearn('noBookmarksDesc')}
          </p>
          <Link href={ROUTES.app.learning.resources}>
            <Button variant="primary" size="sm">{tLearn('browseOpenResources')} &rarr;</Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {bookmarked.map((item) => (
            <Card key={item.id} accentBorder="pink" className="flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <Badge variant="pink">{item.provider}</Badge>
                  <button
                    type="button"
                    onClick={() => handleRemove(item.id)}
                    className="p-1.5 border border-brand-ink/30 text-brand-rose hover:border-brand-rose"
                    aria-label={`${tCommon('remove')} ${item.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <h2 className="font-display text-xl font-bold uppercase text-brand-ink mb-2">{item.title}</h2>
                <p className="text-xs text-brand-ink/75 mb-4">{item.description}</p>
              </div>
              <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-xs font-bold text-brand-orange hover:underline flex items-center gap-1">
                {tLearn('continueLearningLink')} <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
