import React from 'react';
import { CheckCircle2, AlertTriangle, XCircle, Clock } from 'lucide-react';

export function VerificationBadge({ status }) {
  if (status === 'Verified') {
    return (
      <span className="badge badge-verified">
        <CheckCircle2 size={13} /> Verified
      </span>
    );
  }
  if (status === 'Needs Verification') {
    return (
      <span className="badge badge-needs-verification">
        <AlertTriangle size={13} /> Needs Verification
      </span>
    );
  }
  if (status === 'Expired') {
    return (
      <span className="badge badge-expired">
        <XCircle size={13} /> Expired
      </span>
    );
  }
  return (
    <span className="badge badge-unavailable">
      <Clock size={13} /> {status || 'Temporarily Unavailable'}
    </span>
  );
}
