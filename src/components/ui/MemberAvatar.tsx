import { useState } from "react";
import mentorAishaImg from "../../assets/images/mentor_portrait_aisha_1797325989577.jpg";
import mentorKenjiImg from "../../assets/images/mentor_portrait_kenji_1797325990355.jpg";
import mentorLucasImg from "../../assets/images/mentor_portrait_lucas_1797325990544.jpg";
import mentorMayaImg from "../../assets/images/mentor_portrait_maya_1797325989240.jpg";
import type { Member } from "../../types/skillswap";

const BUNDLED_AVATARS: Record<string, string> = {
  "mem-maya": mentorMayaImg,
  "mem-lucas": mentorLucasImg,
  "mem-aisha": mentorAishaImg,
  "mem-kenji": mentorKenjiImg,
};

interface MemberAvatarProps {
  member?: Partial<Pick<Member, "id" | "name" | "avatarUrl" | "initials">>;
  name?: string;
  size?: "sm" | "md" | "lg";
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function MemberAvatar({ member, name = "Student", size = "md" }: MemberAvatarProps) {
  const [imgError, setImgError] = useState(false);
  const displayName = member?.name ?? name;
  const initials = member?.initials ?? getInitials(displayName);
  const avatarUrl = (member?.id && BUNDLED_AVATARS[member.id]) || member?.avatarUrl;

  const sizeClass =
    size === "sm"
      ? "h-8 w-8 text-xs"
      : size === "lg"
        ? "h-12 w-12 text-sm"
        : "h-10 w-10 text-xs";

  if (avatarUrl && !imgError) {
    return (
      <img
        src={avatarUrl}
        alt={displayName}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${sizeClass} rounded-full object-cover border border-slate-200 bg-slate-100 shrink-0`}
      />
    );
  }

  return (
    <span
      aria-label={displayName}
      className={`${sizeClass} inline-flex items-center justify-center rounded-full bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200 shrink-0`}
    >
      {initials}
    </span>
  );
}
