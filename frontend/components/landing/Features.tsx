"use client";

import { motion } from "framer-motion";
import { useLocale } from "@/components/LocaleProvider";

export function Features() {
  const { t, locale } = useLocale();
  const items = [
    { title: t.forWorkers, desc: t.workerDesc, icon: "🛡️", hue: "from-emerald-500/20" },
    { title: t.forFamily, desc: t.familyDesc, icon: "🏠", hue: "from-sky-500/20" },
    { title: t.forNgo, desc: t.ngoDesc, icon: "🤝", hue: "from-violet-500/20" },
  ];

  return (
    <section className="py-16 md:py-20">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="text-center text-3xl font-bold text-slate-900 dark:text-white">{t.featureTitle}</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {items.map((item, i) => (
            <motion.article
              key={item.title}
              className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/50 dark:border-white/10 dark:bg-slate-800/80 dark:shadow-none"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              whileHover={{ y: -6 }}
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${item.hue} to-transparent opacity-0 transition group-hover:opacity-100`} />
              <span className="text-3xl">{item.icon}</span>
              <h3 className="mt-4 text-xl font-semibold text-emerald-900">{item.title}</h3>
              <p className="mt-2 text-slate-600">{item.desc}</p>
            </motion.article>
          ))}
        </div>
        <p className="mt-10 text-center text-xs text-slate-500">
          {locale === "bn" ? t.disclaimerBn : t.disclaimer}
        </p>
      </div>
    </section>
  );
}