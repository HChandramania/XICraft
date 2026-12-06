"use client";

import { BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger, Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/primitives";
import { IS_MOCK } from "@/lib/api";

export function MethodologyDialog({ trigger }: { trigger?: React.ReactNode }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button variant="outline" size="sm">
            <BookOpen /> Methodology
          </Button>
        )}
      </DialogTrigger>
      <DialogContent title="How XICraft works" description="Assumptions, data provenance and limitations.">
        <div className="space-y-4 text-sm leading-relaxed text-fg/80">
          <p>
            XICraft freezes a match at a checkpoint and lets you take control of one team. You change the tactics by
            hand; the backend simulation engine compares your setup with the original. The real match is never
            affected.
          </p>
          <Accordion type="multiple" defaultValue={["model"]}>
            <AccordionItem value="model">
              <AccordionTrigger>What the numbers mean</AccordionTrigger>
              <AccordionContent className="space-y-2 text-fg/70">
                <p>Probabilities come from many sampled continuations of the same frozen checkpoint, run once with the original tactics and once with yours.</p>
                <p>The model is <strong className="text-fg">uncalibrated</strong>. Treat differences as directional. Sensitivity ranges show how results move across tested assumptions — they are not confidence intervals.</p>
                <p>The hypothetical timeline is one sampled continuation. It is not a prediction and contains no real match events, scorers or assists.</p>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="boundaries">
              <AccordionTrigger>Product boundaries</AccordionTrigger>
              <AccordionContent className="space-y-2 text-fg/70">
                <p>All tactical changes are manual. AI analysis is read-only and never changes formation, assignments or instructions.</p>
                <p>The opposition&apos;s tactical policy stays fixed. Its modelled performance may respond to your changes.</p>
                <p>Substitutions, injuries, dismissals and fatigue are not modelled.</p>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="data">
              <AccordionTrigger>Data provenance</AccordionTrigger>
              <AccordionContent className="space-y-2 text-fg/70">
                <p>Each screen labels information as observed, derived, assumed or unknown. Missing statistics are shown as unavailable, never as zero.</p>
                <p>Synthetic demo scenarios use fictional teams and players and are labelled everywhere they appear. They are not real replays.</p>
                {IS_MOCK ? (
                  <p className="text-warn">This build is running against the built-in mock backend. All matches and results are synthetic.</p>
                ) : null}
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </DialogContent>
    </Dialog>
  );
}
