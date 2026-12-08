"use client";

import Link from "next/link";
import { Hammer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/common/empty-state";
import { PageHeader } from "@/components/common/page-header";
import { MessageKey } from "@/core/i18n/messages";
import { useI18n } from "@/core/i18n";

export function ComingSoon({ titleKey, descKey }: { titleKey: MessageKey; descKey: MessageKey }) {
  const { t } = useI18n();
  return (
    <>
      <PageHeader title={t(titleKey)} description={t(descKey)} />
      <EmptyState
        icon={Hammer}
        title={t("soon.title")}
        description={t("soon.body")}
        action={
          <Button asChild>
            <Link href="/interview">{t("soon.cta")}</Link>
          </Button>
        }
      />
    </>
  );
}
