import { CategoriesProvider } from '../entities/category';
import { CurrenciesProvider } from '../entities/currency';
import { PreferencesProvider } from '../entities/preferences';
import { AuthProvider } from '../shared/auth';
import { I18nProvider } from '../shared/i18n';
import { OrderedAccountsProvider } from './providers';
import { AppRouter } from './routes';

/**
 * Root composition: global providers + app router.
 */
export function App() {
    return (
        <I18nProvider>
            <AuthProvider>
                <PreferencesProvider>
                    <CurrenciesProvider>
                        <OrderedAccountsProvider>
                            <CategoriesProvider>
                                <AppRouter />
                            </CategoriesProvider>
                        </OrderedAccountsProvider>
                    </CurrenciesProvider>
                </PreferencesProvider>
            </AuthProvider>
        </I18nProvider>
    );
}

export default App;
