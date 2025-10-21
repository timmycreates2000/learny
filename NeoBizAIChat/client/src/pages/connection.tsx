import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Loader2, QrCode, Smartphone, CheckCircle2, XCircle, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { WhatsappSession } from "@shared/schema";

export default function Connection() {
  const { toast } = useToast();
  const [pairingCode, setPairingCode] = useState("");

  const { data: session, isLoading } = useQuery<WhatsappSession>({
    queryKey: ["/api/whatsapp/session"],
    refetchInterval: 3000,
  });

  const connectMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/whatsapp/connect", {}),
    onSuccess: () => {
      toast({
        title: "Connection initiated",
        description: "Scan the QR code with WhatsApp to connect",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/whatsapp/session"] });
    },
    onError: () => {
      toast({
        title: "Connection failed",
        description: "Unable to initiate WhatsApp connection",
        variant: "destructive",
      });
    },
  });

  const pairMutation = useMutation({
    mutationFn: (code: string) => apiRequest("POST", "/api/whatsapp/pair", { code }),
    onSuccess: () => {
      toast({
        title: "Pairing initiated",
        description: "Check your WhatsApp app for the pairing code",
      });
      setPairingCode("");
      queryClient.invalidateQueries({ queryKey: ["/api/whatsapp/session"] });
    },
    onError: () => {
      toast({
        title: "Pairing failed",
        description: "Invalid pairing code or connection error",
        variant: "destructive",
      });
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: () => apiRequest("POST", "/api/whatsapp/disconnect", {}),
    onSuccess: () => {
      toast({
        title: "Disconnected",
        description: "WhatsApp session has been terminated",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/whatsapp/session"] });
    },
  });

  const getStatusBadge = () => {
    if (!session) return null;

    const statusConfig = {
      connected: { icon: CheckCircle2, color: "bg-chart-2 text-white", label: "Connected" },
      connecting: { icon: Loader2, color: "bg-chart-3 text-white", label: "Connecting..." },
      qr_ready: { icon: QrCode, color: "bg-primary text-primary-foreground", label: "Scan QR Code" },
      disconnected: { icon: XCircle, color: "bg-muted text-muted-foreground", label: "Disconnected" },
    };

    const config = statusConfig[session.status as keyof typeof statusConfig] || statusConfig.disconnected;
    const Icon = config.icon;

    return (
      <Badge className={`${config.color} gap-2 px-3 py-1.5`} data-testid="badge-connection-status">
        <Icon className={`h-4 w-4 ${session.status === "connecting" ? "animate-spin" : ""}`} />
        {config.label}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground">WhatsApp Connection</h1>
        <p className="text-muted-foreground mt-2">
          Connect your WhatsApp account to start using the AI assistant
        </p>
      </div>

      <div className="rounded-lg border border-chart-3/20 bg-chart-3/5 p-4">
        <div className="flex gap-3">
          <AlertCircle className="h-5 w-5 text-chart-3 flex-shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">Deployment Note</p>
            <p className="text-xs text-muted-foreground">
              WhatsApp integration requires a headless browser and may not work in all hosted environments. 
              For production use, deploy to platforms that support Puppeteer (Railway, Heroku, VPS) or use WhatsApp Business API with webhooks.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Connection Status</CardTitle>
                <CardDescription className="mt-1.5">
                  Current WhatsApp session state
                </CardDescription>
              </div>
              {getStatusBadge()}
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : session?.status === "connected" ? (
              <div className="space-y-6">
                <div className="rounded-lg border border-chart-2/20 bg-chart-2/5 p-6">
                  <div className="flex items-start gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-chart-2 text-white">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-foreground">Successfully Connected</h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        Your WhatsApp is connected and ready to receive messages
                      </p>
                      {session.lastConnected && (
                        <p className="text-xs text-muted-foreground mt-2">
                          Connected: {new Date(session.lastConnected).toLocaleString()}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
                <Button
                  variant="destructive"
                  onClick={() => disconnectMutation.mutate()}
                  disabled={disconnectMutation.isPending}
                  className="w-full"
                  data-testid="button-disconnect"
                >
                  {disconnectMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Disconnect WhatsApp
                </Button>
              </div>
            ) : session?.status === "qr_ready" && session.qrCode ? (
              <div className="space-y-6">
                <div className="flex flex-col items-center gap-4">
                  <div className="rounded-lg border-2 border-border bg-white p-4">
                    <img
                      src={session.qrCode}
                      alt="WhatsApp QR Code"
                      className="h-64 w-64"
                      data-testid="img-qr-code"
                    />
                  </div>
                  <div className="text-center">
                    <p className="font-medium text-foreground">Scan with WhatsApp</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Open WhatsApp → Settings → Linked Devices → Link a Device
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="rounded-lg border border-border bg-card p-6 text-center">
                  <div className="flex justify-center mb-4">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
                      <Smartphone className="h-8 w-8 text-muted-foreground" />
                    </div>
                  </div>
                  <h3 className="font-semibold text-foreground">Not Connected</h3>
                  <p className="text-sm text-muted-foreground mt-2">
                    Click below to generate a QR code or use pairing code
                  </p>
                </div>
                <Button
                  onClick={() => connectMutation.mutate()}
                  disabled={connectMutation.isPending}
                  className="w-full"
                  data-testid="button-connect"
                >
                  {connectMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  <QrCode className="mr-2 h-4 w-4" />
                  Generate QR Code
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Alternative Connection</CardTitle>
            <CardDescription className="mt-1.5">
              Use pairing code to connect without QR code
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="pairing-code">Pairing Code</Label>
                <Input
                  id="pairing-code"
                  placeholder="Enter 8-digit code"
                  value={pairingCode}
                  onChange={(e) => setPairingCode(e.target.value)}
                  maxLength={8}
                  data-testid="input-pairing-code"
                />
                <p className="text-xs text-muted-foreground">
                  Get the code from WhatsApp → Settings → Linked Devices
                </p>
              </div>
              <Button
                onClick={() => pairingCode && pairMutation.mutate(pairingCode)}
                disabled={!pairingCode || pairMutation.isPending}
                className="w-full"
                data-testid="button-pair"
              >
                {pairMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Connect with Pairing Code
              </Button>
            </div>

            <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
              <div className="flex gap-3">
                <AlertCircle className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-medium text-foreground">Session Information</p>
                  <p className="text-xs text-muted-foreground">
                    Your WhatsApp session will persist across browser refreshes. Disconnect manually when needed.
                  </p>
                  {session?.sessionId && (
                    <div className="mt-2 rounded bg-background/50 p-2">
                      <p className="text-xs font-mono text-muted-foreground" data-testid="text-session-id">
                        Session ID: {session.sessionId}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
