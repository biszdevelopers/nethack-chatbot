import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';
export default tseslint.config(
    {ignores: ['test/smoke/*']},
    eslint.configs.recommended,
    tseslint.configs.recommended,
    {
        languageOptions: {
            parserOptions: {
                project: './tsconfig.eslint.json',
                tsconfigRootDir: import.meta.dirname,
            },
        },
        rules: {
            '@typescript-eslint/no-explicit-any': 'error',
            '@typescript-eslint/no-unused-vars': ['error', {argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_'}],
            'space-infix-ops': 'off',
            'space-before-blocks': 'off',
            'keyword-spacing': 'off',
            'comma-spacing': 'off',
            'block-spacing': 'off',
            'object-curly-spacing': 'off',
            'array-bracket-spacing': 'off',
            'computed-property-spacing': 'off',
            'func-call-spacing': 'off',
            'key-spacing': 'off',
            'no-trailing-spaces': 'off',
            'eol-last': 'off',
            'padded-blocks': 'off',
            'lines-between-class-members': 'off',
            'padding-line-between-statements': 'off',
        },
    }
);
