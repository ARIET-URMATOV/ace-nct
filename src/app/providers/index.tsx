import { ReactNode } from "react";
import { HeroUIProvider } from "@heroui/system";
import NextIntlProvider from "./NextIntlProvider";
import { ThemeProvider } from "./ThemeProvider";
import Layout from "../layout";

const Providers = ({ children }: { children: ReactNode }) => {
    return (
        <>
            <HeroUIProvider>
                <NextIntlProvider>
                    <ThemeProvider>
                        <Layout>
                            {children}  
                        </Layout>
                    </ThemeProvider>
                </NextIntlProvider>
            </HeroUIProvider>
        </>
    );
};

export default Providers;