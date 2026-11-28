"use client";

import { useMemo, type ReactNode } from "react";
import { ConnectionProvider, WalletProvider } from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import { PhantomWalletAdapter } from "@solana/wallet-adapter-phantom";
import { SolflareWalletAdapter } from "@solana/wallet-adapter-solflare";
import {
  SolanaMobileWalletAdapter,
  createDefaultAddressSelector,
  createDefaultAuthorizationResultCache,
  createDefaultWalletNotFoundHandler,
} from "@solana-mobile/wallet-adapter-mobile";
import type { Adapter } from "@solana/wallet-adapter-base";
import { COMMITMENT, RPC_URL } from "@/lib/config";

export default function WalletProviders({ children }: { children: ReactNode }) {
  const wallets = useMemo(() => {
    const list: Adapter[] = [];
    if (typeof window !== "undefined") {
      list.push(
        new SolanaMobileWalletAdapter({
          addressSelector: createDefaultAddressSelector(),
          appIdentity: {
            name: "Ukweli",
            uri: window.location.origin,
            icon: "/icon.svg",
          },
          authorizationResultCache: createDefaultAuthorizationResultCache(),
          chain: "solana:devnet",
          onWalletNotFound: createDefaultWalletNotFoundHandler(),
        }),
      );
    }
    list.push(new PhantomWalletAdapter(), new SolflareWalletAdapter());
    return list;
  }, []);

  return (
    <ConnectionProvider endpoint={RPC_URL} config={{ commitment: COMMITMENT }}>
      <WalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>{children}</WalletModalProvider>
      </WalletProvider>
    </ConnectionProvider>
  );
}
