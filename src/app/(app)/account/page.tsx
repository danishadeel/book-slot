import type { Metadata } from "next";
import { Avatar } from "@/components/ui/Avatar";
import { PageHeader } from "@/components/ui/PageHeader";
import { roleLabels } from "@/lib/nav";
import { requireUser } from "@/server/dal";

export const metadata: Metadata = { title: "My account" };

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <>
      <PageHeader title="My account" />
      <div className="card" style={{ maxWidth: "32rem" }}>
        <div className="card-body d-flex flex-column gap-3">
          <div className="d-flex align-items-center gap-3">
            <Avatar name={user.name} src={user.image} size={56} />
            <div>
              <div className="fw-semibold fs-5">{user.name}</div>
              <div className="text-muted-pc small">{roleLabels[user.role]}</div>
            </div>
          </div>
          <dl className="row mb-0 small">
            <dt className="col-4 text-muted-pc fw-semibold">Email</dt>
            <dd className="col-8">{user.email}</dd>
            <dt className="col-4 text-muted-pc fw-semibold">Mobile</dt>
            <dd className="col-8 mb-0">{user.phone || "Not set"}</dd>
          </dl>
          <p className="small text-muted-pc mb-0">Editing your details and password arrives in phase 6.</p>
        </div>
      </div>
    </>
  );
}
