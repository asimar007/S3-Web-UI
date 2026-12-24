"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, Check, Lock } from "lucide-react";
import { useCredentialSetup } from "@/hooks/use-credential-setup";

interface CredentialSetupProps {
  onSetupComplete: () => void;
  editing?: boolean;
}

export default function CredentialSetup({
  onSetupComplete,
  editing = false,
}: CredentialSetupProps) {
  const {
    formData,
    vaultPassword,
    confirmVaultPassword,
    loading,
    error,
    success,
    handleInputChange,
    setVaultPassword,
    setConfirmVaultPassword,
    handleSubmit,
  } = useCredentialSetup({ onSetupComplete });

  if (success) {
    return (
      <Card className="w-full max-w-lg p-8 text-center" role="status">
        <Check className="mx-auto mb-4 size-6 text-terminal-green" />
        <CardTitle>Credentials saved</CardTitle>
        <CardDescription className="mt-2">
          Your AWS keys are encrypted in your vault.
        </CardDescription>
      </Card>
    );
  }

  return (
    <Card className="w-full min-w-0 max-w-lg">
      <CardHeader>
        <CardTitle className="pr-6">
          {editing ? "Edit credentials" : "Connect your bucket"}
        </CardTitle>
        <CardDescription>
          {editing
            ? "Replace your saved bucket and vault PIN."
            : "Enter the AWS credentials for your S3 bucket."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {(
            [
              ["email", "Email", "email", "you@example.com"],
              ["awsAccessKeyId", "AWS access key ID", "text", "AKIA…"],
              [
                "awsSecretAccessKey",
                "AWS secret access key",
                "password",
                "Secret access key",
              ],
            ] as const
          ).map(([field, label, type, placeholder]) => (
            <div className="space-y-2" key={field}>
              <Label htmlFor={field}>{label}</Label>
              <Input
                id={field}
                type={type}
                placeholder={placeholder}
                autoComplete={type === "email" ? "email" : "off"}
                value={formData[field]}
                onChange={(e) => handleInputChange(field, e.target.value)}
                required
              />
            </div>
          ))}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="region">AWS region</Label>
              <Input
                id="region"
                value={formData.awsRegion}
                onChange={(e) => handleInputChange("awsRegion", e.target.value)}
                required
                placeholder="ap-south-1"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="bucket">S3 bucket name</Label>
              <Input
                id="bucket"
                value={formData.bucketName}
                onChange={(e) =>
                  handleInputChange("bucketName", e.target.value)
                }
                required
                placeholder="my-bucket"
              />
            </div>
          </div>
          <fieldset className="space-y-4 border-t pt-4">
            <p className="text-sm text-charcoal">
              Your PIN encrypts your AWS keys in this browser. S3 Buddy can’t
              recover a lost PIN.
            </p>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ["vaultPass", "4-digit PIN", vaultPassword, setVaultPassword],
                  [
                    "confirmVaultPass",
                    "Confirm PIN",
                    confirmVaultPassword,
                    setConfirmVaultPassword,
                  ],
                ] as const
              ).map(([id, label, value, update]) => (
                <div className="space-y-2" key={id}>
                  <Label htmlFor={id}>{label}</Label>
                  <Input
                    id={id}
                    type="password"
                    autoComplete="new-password"
                    inputMode="numeric"
                    minLength={4}
                    maxLength={4}
                    value={value}
                    onChange={(e) =>
                      update(e.target.value.replace(/\D/g, "").slice(0, 4))
                    }
                    required
                    placeholder="••••"
                    className="tracking-[.5em]"
                  />
                </div>
              ))}
            </div>
          </fieldset>
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Lock size={16} />
            )}
            {loading ? "Saving…" : "Save to vault"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
