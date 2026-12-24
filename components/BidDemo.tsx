"use client";
import { useState } from "react";

const bids = [
  { who: "Editor A", offer: "₹4,000", time: "3 days" },
  { who: "Editor B", offer: "₹5,500", time: "2 days" },
  { who: "Editor C", offer: "₹3,200", time: "6 days" },
];

export default function BidDemo() {
  const [hired, setHired] = useState<number | null>(null);
  return (
    <div className="demo">
      <p className="demo-title">You’re the creator. Hire an editor.</p>
      <p className="demo-job">Edit a 12-minute travel vlog</p>
      <ul className="bids">
        {bids.map((b, i) => (
          <li key={b.who} data-state={hired === null ? "open" : hired === i ? "hired" : "closed"}>
            <span className="bid-who">{b.who}</span>
            <span className="bid-offer">{b.offer}, {b.time}</span>
            {hired === null ? (
              <button type="button" onClick={() => setHired(i)} aria-label={`Accept the bid from ${b.who}`}>Accept</button>
            ) : (
              <span className="bid-result">{hired === i ? "Hired" : "Closed"}</span>
            )}
          </li>
        ))}
      </ul>
      <div className="demo-foot" aria-live="polite">
        {hired === null ? (
          <span>Sample bids, same rule as the product.</span>
        ) : (
          <>
            <span>One accepted, the rest closed automatically.</span>
            <button type="button" className="text-button" onClick={() => setHired(null)}>Start again</button>
          </>
        )}
      </div>
    </div>
  );
}
