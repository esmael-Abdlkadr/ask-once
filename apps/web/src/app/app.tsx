import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router';
import { CompanyPage } from '../company/company-page';
import { GoogleReturnPage } from '../company/google-return-page';
import { CustomerPage } from '../customers/customer-page';
import { CustomersPage } from '../customers/customers-page';
import { DealsPage } from '../deals/deals-page';
import { QuestionPage } from '../question/question-page';
import { RulesPage } from '../rules/rules-page';
import { TasksPage } from '../tasks/tasks-page';
import { TeamPage } from '../team/team-page';
import { WaitingPage } from '../waiting/waiting-page';
import { WeekPage } from '../week/week-page';
import { Layout } from './layout';
import { Problem } from './problem';

const client = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 5_000 } },
});

const router = createBrowserRouter([
  { path: '/google', element: <GoogleReturnPage />, errorElement: <Problem /> },
  {
    element: <Layout />,
    errorElement: <Problem />,
    children: [
      {
        errorElement: <Problem />,
        children: [
          { index: true, element: <Navigate to="/weeks/1" replace /> },
          { path: 'weeks/:weeksAgo', element: <WeekPage /> },
          { path: 'questions/:topicId', element: <QuestionPage /> },
          { path: 'customers', element: <CustomersPage /> },
          { path: 'customers/:id', element: <CustomerPage /> },
          { path: 'deals', element: <DealsPage /> },
          { path: 'tasks', element: <TasksPage /> },
          { path: 'rules', element: <RulesPage /> },
          { path: 'team', element: <TeamPage /> },
          { path: 'company', element: <CompanyPage /> },
          { path: 'waiting', element: <WaitingPage /> },
          { path: '*', element: <Navigate to="/" replace /> },
        ],
      },
    ],
  },
]);

export function App() {
  return (
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
