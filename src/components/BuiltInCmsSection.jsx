'use client';

import React, { useState, useEffect, useRef } from 'react';
import InlineDeleteButton from './InlineDeleteButton';
import {
  fetchHiddenCmsItems,
  hideBuiltInCmsItem,
  restoreBuiltInCmsItem,
} from '../config/galleryApi';

const BACKEND_MISSING_MSG =
  'Deleting built-in items requires the latest backend (/hidden-items). Run the cms_hidden_items SQL in Supabase and push north_star_backend to Render.';

/**
 * Shared Admin manager card allowing built-in static items to be deleted (hidden)
 * from the live site or restored cleanly.
 */
export default function BuiltInCmsSection({
  module,
  onStatusChange,
  title,
  subtitle,
  items = [],
  hiddenRecords: hiddenRecordsProp,
  onHide,
  onRestore,
  onCustomize,
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [busyKey, setBusyKey] = useState('');
  const [busyRestoreId, setBusyRestoreId] = useState(null);
  const [internalHiddenRecords, setInternalHiddenRecords] = useState([]);
  const [endpointMissing, setEndpointMissing] = useState(false);

  const statusCallbackRef = useRef(onStatusChange);
  useEffect(() => {
    statusCallbackRef.current = onStatusChange;
  }, [onStatusChange]);

  const usesSelfManagedHidden = Boolean(module) && !hiddenRecordsProp;

  useEffect(() => {
    if (!usesSelfManagedHidden) return;
    let active = true;
    fetchHiddenCmsItems(module)
      .then((rows) => {
        if (!active) return;
        setInternalHiddenRecords(rows || []);
        setEndpointMissing(false);
      })
      .catch((err) => {
        if (!active) return;
        if (err?.status === 404) {
          setEndpointMissing(true);
          setInternalHiddenRecords([]);
        } else {
          statusCallbackRef.current?.({
            type: 'error',
            text: err.message || 'Could not load deleted built-in items.',
          });
        }
      });
    return () => {
      active = false;
    };
  }, [module, usesSelfManagedHidden]);

  const hiddenRecords = hiddenRecordsProp || internalHiddenRecords;

  const hiddenByKey = new Map(
    (hiddenRecords || []).map((rec) => [String(rec.itemKey), rec])
  );

  const activeItems = items.filter((item) => !hiddenByKey.has(String(item.itemKey)));
  const removedItems = items.filter((item) => hiddenByKey.has(String(item.itemKey)));

  const q = searchQuery.trim().toLowerCase();
  const visibleActiveItems = q
    ? activeItems.filter((item) =>
        `${item.title || ''} ${item.badge || ''} ${item.meta || ''}`.toLowerCase().includes(q)
      )
    : activeItems;

  const handleConfirmDelete = async (item) => {
    const key = String(item.itemKey);
    setBusyKey(key);
    try {
      if (onHide) {
        await onHide(key, item);
      } else if (module) {
        const created = await hideBuiltInCmsItem(module, key);
        setEndpointMissing(false);
        setInternalHiddenRecords((prev) => {
          if (prev.some((rec) => String(rec.itemKey) === key)) return prev;
          return [...prev, created];
        });
        statusCallbackRef.current?.({
          type: 'success',
          text: `Removed "${item.title}" from the live website. Restore anytime below.`,
        });
      }
    } catch (err) {
      if (err?.status === 404) {
        setEndpointMissing(true);
        statusCallbackRef.current?.({ type: 'error', text: BACKEND_MISSING_MSG });
      } else {
        statusCallbackRef.current?.({
          type: 'error',
          text: err.message || 'Could not remove built-in item.',
        });
      }
    } finally {
      setBusyKey('');
    }
  };

  const handleRestoreClick = async (item, hiddenRec) => {
    setBusyRestoreId(hiddenRec.dbId);
    try {
      if (onRestore) {
        await onRestore(hiddenRec.dbId, item);
      } else if (module) {
        await restoreBuiltInCmsItem(hiddenRec.dbId);
        setInternalHiddenRecords((prev) =>
          prev.filter((rec) => String(rec.dbId) !== String(hiddenRec.dbId))
        );
        statusCallbackRef.current?.({
          type: 'success',
          text: `Restored "${item.title}" to the live website.`,
        });
      }
    } catch (err) {
      statusCallbackRef.current?.({
        type: 'error',
        text: err.message || 'Could not restore built-in item.',
      });
    } finally {
      setBusyRestoreId(null);
    }
  };

  return (
    <div className="bg-white border border-line rounded-2xl p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-line">
        <div>
          <h3 className="text-[17px] sm:text-[18px] font-medium text-ink">
            {title} ({activeItems.length})
          </h3>
          {subtitle && <p className="text-[12.5px] text-muted mt-0.5">{subtitle}</p>}
        </div>

        {items.length > 8 && (
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter built-in items..."
            className="w-full sm:w-56 px-3.5 py-1.5 rounded-full border border-line bg-[#F8FAFC] text-[12.5px] text-ink focus:outline-none focus:border-accent"
          />
        )}
      </div>

      {endpointMissing && (
        <div className="p-3.5 rounded-xl bg-soft border border-accent/25 text-[12.5px] text-muted">
          <span className="font-semibold text-accent">Backend sync pending:</span> Deploy the{' '}
          <code className="px-1 py-0.5 rounded bg-white text-ink">/hidden-items</code> update on{' '}
          <code className="px-1 py-0.5 rounded bg-white text-ink">north_star_backend</code> and create{' '}
          <code className="px-1 py-0.5 rounded bg-white text-ink">cms_hidden_items</code> in Supabase to delete/restore built-in items.
        </div>
      )}

      {visibleActiveItems.length === 0 ? (
        <p className="text-[13.5px] text-muted py-6 text-center">
          {activeItems.length === 0
            ? 'All built-in items in this section have been removed from the website.'
            : 'No built-in items match that filter.'}
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto thin-scrollbar pr-1">
          {visibleActiveItems.map((item) => (
            <div
              key={item.itemKey}
              className="rounded-xl border border-line bg-[#F8FAFC] p-3.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                {item.image && (
                  <img
                    src={item.image}
                    alt={item.title || ''}
                    className="w-12 h-10 rounded-lg object-cover border border-line shrink-0 bg-slate-200"
                    loading="lazy"
                  />
                )}
                <div className="min-w-0">
                  {item.badge && (
                    <span className="inline-block px-2 py-0.5 rounded-full bg-[#EEF5FB] text-[#0B6FB5] text-[10px] font-semibold uppercase tracking-wider mb-1">
                      {item.badge}
                    </span>
                  )}
                  <p className="text-[13.5px] font-semibold text-ink truncate">{item.title}</p>
                  {item.meta && <p className="text-[11.5px] text-muted truncate">{item.meta}</p>}
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                {onCustomize && (
                  <button
                    type="button"
                    onClick={() => onCustomize(item)}
                    className="text-[11px] uppercase tracking-[0.12em] text-[#0B6FB5] hover:underline cursor-pointer"
                  >
                    Edit Copy
                  </button>
                )}
                <InlineDeleteButton
                  busy={busyKey === String(item.itemKey)}
                  onConfirm={() => handleConfirmDelete(item)}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {removedItems.length > 0 && (
        <div className="pt-4 border-t border-line">
          <p className="text-[11px] uppercase tracking-[0.16em] text-muted font-semibold mb-2.5">
            Deleted Built-in Items ({removedItems.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {removedItems.map((item) => {
              const hiddenRec = hiddenByKey.get(String(item.itemKey));
              if (!hiddenRec) return null;
              return (
                <div
                  key={item.itemKey}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-[12px] text-ink"
                >
                  <span className="max-w-[200px] truncate">{item.title}</span>
                  <button
                    type="button"
                    disabled={busyRestoreId === hiddenRec.dbId}
                    onClick={() => handleRestoreClick(item, hiddenRec)}
                    className="text-[10.5px] uppercase tracking-wider font-semibold text-[#0B6FB5] hover:underline disabled:opacity-50 cursor-pointer"
                  >
                    {busyRestoreId === hiddenRec.dbId ? '...' : 'Restore'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
