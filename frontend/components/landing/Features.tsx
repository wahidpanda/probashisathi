"use client";

import { motion } from "framer-motion";
import { Building2, HardHat, HeartHandshake } from "lucide-react";
import { useLocale } from "@/components/LocaleProvider";

export function Features() {
  const { t } = useLocale();
  const items = [
    { title: t.forWorkers, desc: t.workerDesc, icon: HardHat, cls: "from-emerald-500 to-teal-600" },
    { title: t.forFamily, desc: t.familyDesc, icon: HeartHandshake, cls: "from-sky-500 to-blue-600" },
    { title: t.forNgo, desc: t.ngoDesc, icon: Building2, cls: "from-violet-500 to-purple-600" },
  ];

  return (
    <section className="bg-white py-16 dark:bg-slate-900/40 md:py-24">
      <div className="mx-auto max-w-6xl px-4">
        <h2 className="text-center text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white md:text-4xl">
          {t.featureTitle}
        </h2>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {items.map((item, i) => {
            const Icon = item.icon;
            return (
              <motion.article
                key={item.title}
                className="card card-hover p-6"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <span className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg ${item.cls}`}>
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{item.desc}</p>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
