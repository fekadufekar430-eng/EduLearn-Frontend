import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, GraduationCap, BookOpen, Award, Settings } from 'lucide-react';
import api from '../../services/api';
import AccountProfileView from '../../components/account/AccountProfileView';
import { StatCard, Button } from '../../components/common/UI';
import { StatCardSkeleton } from '../../components/common/Skeleton';

export default function AdminProfilePage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get('/admin/dashboard')
      .then((res) => {
        if (active) setSummary(res.data?.data || null);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <AccountProfileView title="Profile" roleLabel="Administrator">
      {loading ? (
        <StatCardSkeleton count={4} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={Users}
            value={Number(summary?.users?.students || 0).toLocaleString()}
            label="Students"
          />
          <StatCard
            icon={GraduationCap}
            value={Number(summary?.users?.instructors || 0).toLocaleString()}
            label="Instructors"
          />
          <StatCard
            icon={BookOpen}
            value={Number(summary?.courses?.total_courses || 0).toLocaleString()}
            label="Courses"
          />
          <StatCard
            icon={Award}
            value={Number(summary?.certificates?.certificates_issued || 0).toLocaleString()}
            label="Certificates Issued"
          />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-5 py-4">
        <div>
          <p className="text-xs font-semibold text-slate-900">Security &amp; Platform Settings</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Update your administrator password, platform config, and audit log filters.
          </p>
        </div>
        <Link to="/admin/settings">
          <Button variant="secondary" size="sm">
            <Settings className="h-3.5 w-3.5" /> Open Settings
          </Button>
        </Link>
      </div>
    </AccountProfileView>
  );
}