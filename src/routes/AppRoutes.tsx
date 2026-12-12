import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { ChildLayout } from '../layouts/ChildLayout';
import { Dashboard } from '../pages/Dashboard';
import { ReadingPage } from '../features/reading/ReadingPage';
import { SpeakingPage } from '../features/speaking/SpeakingPage';
import { HumanBodyPage } from '../features/human-body/HumanBodyPage';

export const AppRoutes = () => {
    return (
        <Routes>
            <Route path="/" element={<ChildLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="reading" element={<ReadingPage />} />
                <Route path="speaking" element={<SpeakingPage />} />
                <Route path="human-body" element={<HumanBodyPage />} />
            </Route>
        </Routes>
    );
};
