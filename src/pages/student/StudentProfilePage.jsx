import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Mail,
  ArrowRight,
} from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { formatDate, formatLevel } from '../../utils/formatters';
import AccountProfileView from '../../components/account/AccountProfileView';
import { Badge, Button } from '../../components/common/UI';
import StatusBadge from '../../components/common/StatusBadge';
import { SkeletonLine } from '../../components/common/Skeleton';

export default function StudentProfilePage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role_key === 'administrator';

  const [certificates, setCertificates] = useState([]);
  const [completedCourses, setCompletedCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    Promise.all([
      api.get('/certificates/me').catch(() => ({ data: { data: [] } })),
      api.get('/learning/enrollments/me').catch(() => ({ data: { data: [] } })),
    ])
      .then(([certRes, enrollRes]) => {
        if (!active) return;
        const certs = Array.isArray(certRes.data?.data) ? certRes.data.data : [];
        const enrolls = Array.isArray(enrollRes.data?.data) ? enrollRes.data.data : [];
        setCertificates(certs.filter((c) => !c.revoked_at));
        setCompletedCourses(
          enrolls.filter(
            (e) => e.status === 'completed' || Number(e.progress_percent || 0) >= 100
          )
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <AccountProfileView title="Profile" roleLabel={isAdmin ? 'Administrator' : 'Student'}>
      {/* Account Verification Summary */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-5 py-4">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
              user?.email_verified
                ? 'border-emerald-200 bg-emerald-50 text-emerald-600'
                : 'border-amber-200 bg-amber-50 text-amber-600'
            }`}
          >
            {user?.email_verified ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <Mail className="h-4 w-4" />
            )}
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-900">Account Verification</p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {user?.email_verified
                ? isAdmin
                  ? `${user.email} is verified with full administrative and learner access.`
                  : `${user.email} is verified and eligible for official completion certificates.`
                : `${user?.email} has not been verified yet. Confirm your email from Settings.`}
            </p>
          </div>
        </div>

        <Badge color={user?.email_verified ? 'green' : 'yellow'}>
          {user?.email_verified ? 'Verified' : 'Unverified'}
        </Badge>
      </section>

      {/* Earned Credentials & Completed Courses (learner identity without duplicating dashboard KPIs) */}
      <div className="grid gap-5 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200/80 bg-white lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Verified Credentials ({certificates.length})
              </h2>
              <p className="text-[11px] text-slate-500">
                Certificates earned under this account
              </p>
            </div>
            <Link
              to="/student/certificates"
              className="text-xs font-medium text-brand-600 hover:underline"
            >
              View all →
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3 p-5">
              <SkeletonLine className="h-12 w-full" />
              <SkeletonLine className="h-12 w-full" />
            </div>
          ) : certificates.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-5 py-10 text-center">
              <Award className="h-6 w-6 text-slate-400" />
              <p className="mt-2 text-xs font-semibold text-slate-700">No credentials yet</p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Verified certificates you earn will be showcased here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {certificates.map((cert) => (
                <div
                  key={cert.certificate_id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50/70"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {cert.course_title}
                      </p>
                      <StatusBadge status="valid" />
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                      Issued {formatDate(cert.issued_at)}
                    </p>
                  </div>
                  <Link
                    to={`/verify/${encodeURIComponent(cert.verification_code)}`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:border-slate-300 hover:text-brand-600"
                  >
                    Verify <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-slate-200/80 bg-white lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Completed Courses ({completedCourses.length})
              </h2>
              <p className="text-[11px] text-slate-500">
                Courses finished at 100% completion
              </p>
            </div>
            <Link
              to="/student/courses"
              className="text-xs font-medium text-brand-600 hover:underline"
            >
              My courses →
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3 p-5">
              <SkeletonLine className="h-12 w-full" />
              <SkeletonLine className="h-12 w-full" />
            </div>
          ) : completedCourses.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-5 py-10 text-center">
              <BookOpen className="h-6 w-6 text-slate-400" />
              <p className="mt-2 text-xs font-semibold text-slate-700">No completed courses yet</p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Finished courses will appear on your learning record.
              </p>
              <Link to="/courses" className="mt-3">
                <Button variant="secondary" size="sm">
                  Browse Catalog <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {completedCourses.map((course) => (
                <div
                  key={course.enrollment_id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 transition hover:bg-slate-50/70"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {course.course_title}
                      </p>
                      <StatusBadge status="completed" />
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {course.level ? `${formatLevel(course.level)} · ` : ''}100% completed
                    </p>
                  </div>
                  <Link
                    to={`/courses/${course.course_id}`}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:border-slate-300 hover:text-brand-600"
                  >
                    Overview <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AccountProfileView>
  );
}