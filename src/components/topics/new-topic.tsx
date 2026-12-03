import { useTopicImage } from "@/lib/use-topic-image";
import { CaseSensitive } from "lucide-react";
import { Card, Separator } from "../ui";
import type { Topic } from "@/types/topic.type";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import "dayjs/locale/ko";
import { useNavigate } from "react-router";
import { supabase } from "@/lib/supabase";
import { useEffect, useState } from "react";

// ★ 불필요해진 toast import 제거

dayjs.extend(relativeTime);
dayjs.locale("ko");

interface Props {
  props: Topic;
}

function extractTextFromContent(content: string | any[], maxChars = 200) {
  try {
    const parsed = typeof content === "string" ? JSON.parse(content) : content;

    if (!Array.isArray(parsed)) {
      console.warn("content 데이터 타입이 배열이 아닙니다.");
      return "";
    }

    let result = "";

    for (const block of parsed) {
      if (Array.isArray(block.content)) {
        for (const child of block.content) {
          if (child?.text) {
            result += child.text + " ";

            if (result.length >= maxChars) {
              return result.slice(0, maxChars) + "...";
            }
          }
        }
      }
    }

    return result.trim();
  } catch (error) {
    console.log("콘텐츠 파싱 실패: ", error);
    return "";
  }
}

// ★ 공개 프로필에서 닉네임만 조회
async function findUserById(id: string) {
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("nickname")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      console.error("프로필 조회 실패:", error);
      return "알 수 없는 사용자";
    }

    return data?.nickname || "알 수 없는 사용자";
  } catch (error) {
    console.error(error);
    return "알 수 없는 사용자";
  }
}

export function NewTopicCard({ props }: Props) {
  const navigate = useNavigate();
  const thumbnailUrl = useTopicImage(props.thumbnail);

  // ★ 닉네임 초기값 설정
  const [nickname, setNickname] = useState<string>("작성자");

  // ★ 작성자 닉네임 조회
  useEffect(() => {
    let cancelled = false;

    async function fetchNickname() {
      const name = await findUserById(props.author);

      if (!cancelled) {
        setNickname(name);
      }
    }

    fetchNickname();

    return () => {
      cancelled = true;
    };
  }, [props.author]);

  return (
    <Card
      className="w-full h-fit p-4 gap-4 cursor-pointer"
      onClick={() => navigate(`/topics/${props.id}/detail`)}
    >
      <div className="flex items-start gap-4">
        <div className="flex-1 flex flex-col items-start">
          {/* 썸네일과 제목 */}
          <h3 className="h-16 text-base font-semibold tracking-tight line-clamp-2">
            <CaseSensitive size={16} className="text-muted-foreground" />
            <p>{props.title}</p>
          </h3>

          {/* 본문 */}
          <p className="line-clamp-3 text-muted-foreground">
            {extractTextFromContent(props.content)}
          </p>
        </div>

        <img
          src={thumbnailUrl || undefined}
          alt="@THUMBNAIL"
          className="w-35 h-35 aspect-square rounded-lg object-cover"
        />
      </div>

      <Separator />

      <div className="w-full flex items-center justify-between">
        <p>{nickname}</p>
        <p>{dayjs(props.created_at).fromNow()}</p>
      </div>
    </Card>
  );
}
