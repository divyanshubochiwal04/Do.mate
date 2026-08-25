'use client';

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Check, X } from 'lucide-react';
import { api } from '../../lib/api';
import { ReviewStatus, Review } from '@domate/types';

export const ReviewsView: React.FC = () => {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState<Record<string, string>>({});

  const { data: queue, isLoading } = useQuery<Review[]>({
    queryKey: ['reviews'],
    queryFn: () => api.get<Review[]>('/reviews/queue'),
  });

  const verdictMutation = useMutation({
    mutationFn: ({ reviewId, status }: { reviewId: string; status: ReviewStatus }) =>
      api.post(`/reviews/${reviewId}/verdict`, {
        status,
        feedback: feedback[reviewId] || undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
    },
  });

  const reviews = queue || [];

  return (
    <div className="flex-1 h-screen overflow-y-auto p-6 bg-background/95 max-w-4xl mx-auto w-full">
      <div className="pb-4 border-b border-border mb-6">
        <h2 className="text-xl font-bold text-foreground tracking-tight">Review Queue & Workflows</h2>
        <p className="text-xs text-muted-foreground mt-0.5">Approve, reject, or request changes on completed work</p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">
          Loading reviews...
        </div>
      ) : reviews.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground text-sm">
          No reviews currently pending in your queue.
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => {
            const isPending = review.status === ReviewStatus.PENDING;

            return (
              <div key={review.id} className="p-4 rounded-xl bg-card border border-border/80 shadow-sm space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                        review.status === ReviewStatus.APPROVED
                          ? 'bg-emerald-500/20 text-emerald-400'
                          : review.status === ReviewStatus.REJECTED
                          ? 'bg-rose-500/20 text-rose-400'
                          : 'bg-amber-500/20 text-amber-400'
                      }`}
                    >
                      {review.status}
                    </span>
                    <h3 className="text-sm font-bold text-foreground mt-1.5">
                      {(review as any).task?.title || 'Task Review'}
                    </h3>
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    {new Date(review.submittedAt).toLocaleDateString()}
                  </span>
                </div>

                {isPending && (
                  <div className="pt-2 border-t border-border/60 space-y-2.5">
                    <input
                      type="text"
                      placeholder="Optional feedback / comments..."
                      value={feedback[review.id] || ''}
                      onChange={(e) => setFeedback({ ...feedback, [review.id]: e.target.value })}
                      className="w-full bg-secondary/50 border border-border rounded-lg px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                    />

                    <div className="flex items-center gap-2 justify-end">
                      <button
                        onClick={() =>
                          verdictMutation.mutate({ reviewId: review.id, status: ReviewStatus.REJECTED })
                        }
                        className="px-3 py-1.5 rounded-lg bg-rose-600/20 text-rose-400 hover:bg-rose-600/30 text-xs font-semibold flex items-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" /> Reject
                      </button>
                      <button
                        onClick={() =>
                          verdictMutation.mutate({ reviewId: review.id, status: ReviewStatus.APPROVED })
                        }
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-semibold flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" /> Approve
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
