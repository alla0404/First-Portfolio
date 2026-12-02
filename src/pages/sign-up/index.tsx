import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router";
import { supabase } from "@/lib/supabase";

import { zodResolver } from "@hookform/resolvers/zod";
import { useAuthStore } from "@/stores";
import { useForm } from "react-hook-form";
import { z } from "zod";

import {
  Button,
  Input,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Label,
  Checkbox,
  Separator,
} from "@/components/ui";
import { ArrowLeft, Asterisk, ChevronRight } from "lucide-react";
import { toast } from "sonner";

const formSchema = z
  .object({
    email: z.string().trim().email({
      message: "올바른 형식의 이메일 주소를 입력해주세요.",
    }),
    password: z.string().min(8, {
      message: "비밀번호는 최소 8자 이상이어야 합니다.",
    }),
    confirmPassword: z.string().min(8, {
      message: "비밀번호 확인을 입력해 주세요.",
    }),
  })
  .superRefine(({ password, confirmPassword }, ctx) => {
    if (password !== confirmPassword) {
      ctx.addIssue({
        code: "custom",
        message: "비밀번호가 일치하지 않습니다.",
        path: ["confirmPassword"],
      });
    }
  });

export default function SignUp() {
  const navigate = useNavigate();
  const setUser = useAuthStore((state) => state.setUser);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const [serviceAgreed, setServiceAgreed] = useState(false);
  const [privacyAgreed, setPrivacyAgreed] = useState(false);
  const [marketingAgreed, setMarketingAgreed] = useState(false);

  // ★ 회원가입 진행 상태
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCheckService = () => setServiceAgreed((prev) => !prev);

  const handleCheckPrivacy = () => setPrivacyAgreed((prev) => !prev);

  const handleCheckMarketing = () => setMarketingAgreed((prev) => !prev);

  useEffect(() => {
    const checkSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session?.user) {
        setUser({
          id: session.user.id,
          email: session.user.email ?? "",
          // ★ 관리자 권한 정보 확인
          role: session.user.app_metadata?.role ?? "authenticated",
        });

        navigate("/", { replace: true });
      }
    };

    checkSession();
  }, [navigate, setUser]);

  // ★ 회원가입 처리 구조 개선
  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (isSubmitting) return;

    if (!serviceAgreed || !privacyAgreed) {
      toast.warning("필수 동의항목을 체크해주세요.");
      return;
    }

    setIsSubmitting(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,

        // ★ 약관 동의 정보를 Supabase Auth에 전달
        options: {
          data: {
            service_agreed: serviceAgreed,
            privacy_agreed: privacyAgreed,
            marketing_agreed: marketingAgreed,
          },
        },
      });

      if (error) {
        console.error("회원가입 오류:", error.message);
        toast.error(error.message);
        return;
      }

      if (!data.user) {
        toast.error("회원가입 요청을 처리하지 못했습니다.");
        return;
      }

      // ★ public.user에 직접 INSERT하지 않음
      // 회원 정보 저장은 DB 트리거가 담당

      // ★ 이메일 인증 없이 세션이 생성된 경우
      if (data.session) {
        toast.success("회원가입을 완료하였습니다.");
        navigate("/", { replace: true });
        return;
      }

      // ★ 이메일 인증이 필요한 경우
      toast.success(
        "가입 요청이 접수되었습니다. 이메일 인증 안내를 확인해주세요.",
        {
          duration: 8000,
        },
      );

      navigate("/sign-in", { replace: true });
    } catch (error) {
      console.error("회원가입 오류:", error);
      toast.error("회원가입 중 오류가 발생했습니다.");
    } finally {
      // ★ 성공 또는 실패 후 버튼 활성화
      setIsSubmitting(false);
    }
  };

  return (
    <main className="w-full h-full min-h-180 flex items-start justify-center p-6 gap-6">
      <div className="w-full max-w-100 flex flex-col px-6 gap-6">
        <div className="flex flex-col">
          <h4 className="scroll-m-20 text-xl font-semibold tracking-tight">
            회원가입
          </h4>
          <p className="text-muted-foreground">
            회원가입을 위한 정보를 입력해주세요.
          </p>
        </div>

        <div className="grid gap-3">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>이메일</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        autoComplete="email"
                        placeholder="이메일 주소를 입력하세요."
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>비밀번호</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        autoComplete="new-password"
                        placeholder="비밀번호를 입력하세요."
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>비밀번호 확인</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        autoComplete="new-password"
                        placeholder="비밀번호 확인을 입력하세요."
                        {...field}
                      />
                    </FormControl>
                    <FormMessage className="text-xs" />
                  </FormItem>
                )}
              />

              <div className="grid gap-2">
                <div className="grid gap-2">
                  <div className="flex items-center gap-1">
                    <Asterisk size={14} className="text-[#F96859]" />
                    <Label>필수 동의항목</Label>
                  </div>

                  <div className="flex flex-col">
                    <div className="w-full flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          className="w-4.5 h-4.5"
                          checked={serviceAgreed}
                          onCheckedChange={handleCheckService}
                        />
                        서비스 이용약관 동의
                      </div>

                      <Button
                        type="button"
                        variant="link"
                        className="p-0! gap-1"
                      >
                        <p className="text-xs">자세히 보기</p>
                        <ChevronRight className="mt-0.5" />
                      </Button>
                    </div>

                    <div className="w-full flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          className="w-4.5 h-4.5"
                          checked={privacyAgreed}
                          onCheckedChange={handleCheckPrivacy}
                        />
                        개인정보 수집 및 이용동의
                      </div>

                      <Button
                        type="button"
                        variant="link"
                        className="p-0! gap-1"
                      >
                        <p className="text-xs">자세히 보기</p>
                        <ChevronRight className="mt-0.5" />
                      </Button>
                    </div>
                  </div>
                </div>

                <Separator />

                <div className="grid gap-2">
                  <Label>선택 동의항목</Label>

                  <div className="flex flex-col">
                    <div className="w-full flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Checkbox
                          className="w-4.5 h-4.5"
                          checked={marketingAgreed}
                          onCheckedChange={handleCheckMarketing}
                        />
                        마케팅 및 광고 수신 동의
                      </div>

                      <Button
                        type="button"
                        variant="link"
                        className="p-0! gap-1"
                      >
                        <p className="text-xs">자세히 보기</p>
                        <ChevronRight className="mt-0.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="w-full flex flex-col gap-3">
                <div className="flex items-center gap-2">
                  {/* ★ 뒤로가기 기능 추가 */}
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => navigate(-1)}
                    disabled={isSubmitting}
                    aria-label="뒤로가기"
                  >
                    <ArrowLeft />
                  </Button>

                  {/* ★ 회원가입 중 중복 클릭 방지 */}
                  <Button
                    type="submit"
                    variant="outline"
                    className="flex-1 bg-sky-800/50!"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "회원가입 진행 중..." : "회원가입"}
                  </Button>
                </div>

                <div className="text-center">
                  이미 계정이 있으신가요?
                  <NavLink to="/sign-in" className="underline ml-1">
                    로그인
                  </NavLink>
                </div>
              </div>
            </form>
          </Form>
        </div>
      </div>
    </main>
  );
}
