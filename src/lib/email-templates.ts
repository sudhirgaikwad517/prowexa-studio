// Starting text for emails sent from the admin panel. The admin always sees and can edit the
// subject and body before sending; the server wraps the text in the branded email layout.

export interface InterviewDetails {
  date: string; // yyyy-mm-dd
  time: string; // HH:mm
  mode: "Video call" | "In person" | "Phone call";
  location: string; // meeting link, office address or phone number
  duration: string;
  interviewer: string;
  round: string;
}

export interface OfferDetails {
  joiningDate: string;
  nextSteps: string;
}

export interface TemplateContext {
  name: string;
  role: string;
  interview?: InterviewDetails;
  offer?: OfferDetails;
  service?: string;
}

export interface EmailTemplate {
  id: string;
  label: string;
  /** Status to move the record to when this email is sent (admin can untick). */
  status?: string;
  needs?: "interview" | "offer";
  build: (ctx: TemplateContext) => { subject: string; body: string };
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

export function formatInterviewWhen(i: InterviewDetails) {
  if (!i.date) return "";
  const d = new Date(`${i.date}T${i.time || "10:00"}`);
  const date = d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const time = d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", hour12: true });
  return `${date} at ${time} IST`;
}

export const CANDIDATE_TEMPLATES: EmailTemplate[] = [
  {
    id: "shortlisted",
    label: "Shortlisted",
    status: "shortlisted",
    build: ({ name, role }) => ({
      subject: `Your application for ${role} has been shortlisted | Prowexa Technologies`,
      body: `Dear ${firstName(name)},

Thank you for applying for the ${role} role at Prowexa Technologies. We have reviewed your profile and are happy to let you know that you have been shortlisted for the next stage.

Our team will contact you shortly with the interview schedule. In the meantime, please reply to this email if you have any questions.

We look forward to speaking with you.`,
    }),
  },
  {
    id: "interview",
    label: "Interview invitation",
    status: "interview",
    needs: "interview",
    build: ({ name, role, interview }) => {
      const i = interview!;
      const where =
        i.mode === "Video call"
          ? `- Meeting link: ${i.location || "(link to follow)"}`
          : i.mode === "Phone call"
            ? `- We will call you on: ${i.location || "your registered number"}`
            : `- Venue: ${i.location || "Prowexa Technologies, Balewadi, Pune"}`;
      return {
        subject: `Interview invitation: ${role} | Prowexa Technologies`,
        body: `Dear ${firstName(name)},

Thank you for your interest in the ${role} role. We would like to invite you to an interview.

- Round: ${i.round || "Technical interview"}
- Date and time: ${formatInterviewWhen(i)}
- Mode: ${i.mode}
${where}
- Duration: ${i.duration || "45 minutes"}${i.interviewer ? `\n- Interviewer: ${i.interviewer}` : ""}

Please reply to this email to confirm your availability. If this time does not work for you, let us know a few slots that suit you and we will try to reschedule.

${i.mode === "In person" ? "Please carry a printed copy of your resume and a government photo ID." : "Please join from a quiet place with a stable internet connection, and keep your camera on."}

Best of luck, and we look forward to meeting you.`,
      };
    },
  },
  {
    id: "offered",
    label: "Selected / offer",
    status: "offered",
    needs: "offer",
    build: ({ name, role, offer }) => ({
      subject: `Congratulations! You have been selected for ${role} | Prowexa Technologies`,
      body: `Dear ${firstName(name)},

Congratulations! We are delighted to inform you that you have been selected for the ${role} role at Prowexa Technologies.

${offer?.nextSteps || "Our HR team will share the formal offer letter with compensation details shortly."}${offer?.joiningDate ? `\n\nProposed joining date: ${new Date(offer.joiningDate).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}` : ""}

Please reply to this email to confirm your acceptance or if you have any questions.

Welcome to the Prowexa family. We are excited to have you on board.`,
    }),
  },
  {
    id: "rejected",
    label: "Not selected",
    status: "rejected",
    build: ({ name, role }) => ({
      subject: `Update on your application for ${role} | Prowexa Technologies`,
      body: `Dear ${firstName(name)},

Thank you for your interest in the ${role} role at Prowexa Technologies and for the time you invested in the process.

After careful consideration, we have decided to move forward with other candidates whose experience more closely matches the current requirements of this role.

This was not an easy decision. We will keep your profile on file and may reach out if a suitable opening comes up. You are also welcome to apply for future roles on our careers page: https://www.prowexa.com/careers

We wish you every success in your career.`,
    }),
  },
  {
    id: "on_hold",
    label: "On hold",
    status: "on_hold",
    build: ({ name, role }) => ({
      subject: `Your application for ${role} | Prowexa Technologies`,
      body: `Dear ${firstName(name)},

Thank you for your patience. Your application for the ${role} role is still under consideration, but the hiring timeline for this position has moved.

We will get back to you as soon as we have an update. Please feel free to reply if your availability changes in the meantime.`,
    }),
  },
  {
    id: "custom",
    label: "Custom message",
    build: ({ name, role }) => ({
      subject: `Regarding your application for ${role} | Prowexa Technologies`,
      body: `Dear ${firstName(name)},

`,
    }),
  },
];

export const LEAD_TEMPLATES: EmailTemplate[] = [
  {
    id: "reply",
    label: "Reply / follow-up",
    status: "contacted",
    build: ({ name, service }) => ({
      subject: `Re: your inquiry about ${service || "your project"} | Prowexa Technologies`,
      body: `Dear ${firstName(name)},

Thank you for reaching out to Prowexa Technologies about ${service || "your project"}. We have gone through your requirements and would love to understand them in more detail.

Could you share a convenient time for a 30-minute call this week? We can walk you through our approach, a rough timeline and the next steps.

Looking forward to hearing from you.`,
    }),
  },
  {
    id: "meeting",
    label: "Schedule a call",
    status: "qualified",
    needs: "interview",
    build: ({ name, interview }) => {
      const i = interview!;
      return {
        subject: "Discovery call with Prowexa Technologies",
        body: `Dear ${firstName(name)},

Thank you for your time. As discussed, here are the details of our call:

- Date and time: ${formatInterviewWhen(i)}
- Mode: ${i.mode}
- ${i.mode === "Video call" ? "Meeting link" : i.mode === "Phone call" ? "Phone" : "Venue"}: ${i.location || "(to follow)"}
- Duration: ${i.duration || "30 minutes"}

Please reply to confirm, or suggest another time that suits you better.`,
      };
    },
  },
  {
    id: "proposal",
    label: "Proposal sent",
    status: "proposal",
    build: ({ name, service }) => ({
      subject: `Proposal for ${service || "your project"} | Prowexa Technologies`,
      body: `Dear ${firstName(name)},

Thank you for the opportunity. Here is a summary of our proposal for ${service || "your project"}:

- Scope:
- Timeline:
- Investment:

We are happy to walk you through it on a call and adjust it to your priorities. Let us know a convenient time.`,
    }),
  },
  {
    id: "custom",
    label: "Custom message",
    build: ({ name }) => ({
      subject: "Prowexa Technologies",
      body: `Dear ${firstName(name)},

`,
    }),
  },
];
