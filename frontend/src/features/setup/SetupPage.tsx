import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Card, CardHeader, cn, Input, Select, Textarea } from "@/components/ui";
import { useAuth } from "@/features/auth/AuthProvider";
import { api } from "@/lib/api";
import { usePageMeta } from "@/lib/usePageMeta";
import type { Language } from "@/shared";

const STEPS = ["Academics", "Personal & Language", "Skills & Links"];

/** Full student configuration wizard (also used right after Google sign-in, F-05). */
export default function SetupPage() {
  usePageMeta("Configure student profile - EngiMate", "Set up your full student details.");
  const { user, setUser } = useAuth();
  const client = useQueryClient();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [universityId, setUniversityId] = useState(user?.universityId ?? "");
  const [branchId, setBranchId] = useState(user?.branchId ?? "");
  const [semester, setSemester] = useState(String(user?.semester ?? ""));
  const [name, setName] = useState(user?.name ?? "");
  const [language, setLanguage] = useState<Language>(user?.language ?? "en");
  const [phone, setPhone] = useState(user?.profile?.phone ?? "");
  const [about, setAbout] = useState(user?.profile?.about ?? "");
  const [skillsText, setSkillsText] = useState(user?.profile?.skills?.join(", ") ?? "");
  const [github, setGithub] = useState(user?.profile?.links?.github ?? "");
  const [linkedin, setLinkedin] = useState(user?.profile?.links?.linkedin ?? "");
  const [portfolio, setPortfolio] = useState(user?.profile?.links?.portfolio ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const options = useQuery({
    queryKey: ["academic-profile-options"],
    queryFn: async () => {
      const [universities, branches] = await Promise.all([
        api.academics.universities(),
        api.academics.branches(),
      ]);
      return { universities, branches };
    },
  });

  const stepValid =
    step === 0
      ? Boolean(universityId && branchId && semester)
      : step === 1
        ? name.trim().length >= 2
        : true;

  const save = async () => {
    setSaving(true);
    setError("");
    const skills = skillsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 20);
    try {
      const updated = await api.updateOnboarding({
        name: name.trim() || undefined,
        universityId,
        branchId,
        semester: Number(semester),
        collegeId: user?.collegeId,
        language,
        phone: phone.trim() || undefined,
        about: about.trim() || undefined,
        skills: skills.length ? skills : undefined,
        links: {
          github: github.trim() || undefined,
          linkedin: linkedin.trim() || undefined,
          portfolio: portfolio.trim() || undefined,
        },
      });
      setUser(updated);
      await client.invalidateQueries();
      navigate(user?.role === "platformAdmin" ? "/admin/workspace" : "/student");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save. Try again.");
      setSaving(false);
    }
  };

  return (
    <div className="mt-6 max-w-2xl">
      <Card className="space-y-5">
        <CardHeader icon="users" tone="brand" title="Configure your student profile" />
        <ol className="flex gap-2">
          {STEPS.map((label, i) => (
            <li key={label} aria-current={i === step ? "step" : undefined} className="flex-1">
              <span className={cn("block h-2 rounded-full", i <= step ? "bg-sun" : "bg-soft")} />
              <span className="mt-1 block text-xs font-bold text-mute">{label}</span>
            </li>
          ))}
        </ol>

        {options.isError && (
          <p role="alert" className="text-sm font-semibold text-warn">
            Could not load the choices. Please refresh.
          </p>
        )}

        {step === 0 && (
          <div className="space-y-4">
            <Select
              label="University"
              value={universityId}
              onChange={(e) => setUniversityId(e.target.value)}
            >
              <option value="">Choose your university</option>
              {options.data?.universities.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name}
                </option>
              ))}
            </Select>
            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                label="Branch / Stream"
                value={branchId}
                onChange={(e) => setBranchId(e.target.value)}
              >
                <option value="">Choose your branch</option>
                {options.data?.branches.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))}
              </Select>
              <Select
                label="Semester"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
              >
                <option value="">Choose semester</option>
                {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={String(n)}>
                    Semester {n}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Full name"
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <Select
                label="Preferred language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
              >
                <option value="en">English</option>
                <option value="bn">বাংলা (Bengali)</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </Select>
            </div>
            <Input
              label="Phone number (optional)"
              type="tel"
              maxLength={24}
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <Textarea
              label="About you / career goal (optional)"
              rows={3}
              maxLength={500}
              placeholder="e.g. First-year CSE student interested in embedded systems and full-stack apps."
              value={about}
              onChange={(e) => setAbout(e.target.value)}
            />
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <Input
              label="Skills (comma-separated, optional)"
              placeholder="e.g. C, Python, AutoCAD, Circuits"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="GitHub URL (optional)"
                type="url"
                placeholder="https://github.com/username"
                value={github}
                onChange={(e) => setGithub(e.target.value)}
              />
              <Input
                label="LinkedIn URL (optional)"
                type="url"
                placeholder="https://linkedin.com/in/username"
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
              />
            </div>
            <Input
              label="Portfolio URL (optional)"
              type="url"
              placeholder="https://your-portfolio.in"
              value={portfolio}
              onChange={(e) => setPortfolio(e.target.value)}
            />
          </div>
        )}

        <div className="flex justify-between gap-3 pt-1">
          <Button variant="outline" disabled={step === 0} onClick={() => setStep(step - 1)}>
            Back
          </Button>
          <Button
            disabled={!stepValid}
            loading={saving}
            onClick={() => (step < 2 ? setStep(step + 1) : void save())}
          >
            {step < 2 ? "Next" : "Save full profile"}
          </Button>
        </div>
        {error && (
          <p role="alert" className="text-sm font-semibold text-warn">
            {error}
          </p>
        )}
      </Card>
    </div>
  );
}
